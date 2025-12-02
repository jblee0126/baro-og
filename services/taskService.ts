import { 
  collection, 
  getDocs, 
  getDoc,
  doc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  query,
  addDoc,
  serverTimestamp,
  orderBy,
  limit
} from 'firebase/firestore';
import { db, auth } from './firebase'; 
import { Task, TaskStatus, ActivityType, ActivityLog, ActivityChange } from "../types";

const COLLECTION_NAME = 'tasks';
const LOG_COLLECTION = 'activity_logs';

// Helper for logging activity
const logActivity = async (
    action: ActivityType, 
    taskId: string, 
    taskTitle: string, 
    details?: string,
    changes?: ActivityChange[]
) => {
    const user = auth.currentUser;
    if (!user) return;

    try {
        await addDoc(collection(db, LOG_COLLECTION), {
            action,
            taskId,
            taskTitle,
            userId: user.uid,
            userName: user.displayName || user.email?.split('@')[0] || 'Unknown',
            timestamp: serverTimestamp(),
            details: details || null,
            changes: changes || null
        });
    } catch (error) {
        console.error("Failed to log activity:", error);
    }
}

// Helper to fetch task title (for actions where we only have ID)
const getTaskTitle = async (taskId: string): Promise<string> => {
    try {
        const snap = await getDoc(doc(db, COLLECTION_NAME, taskId));
        if (snap.exists()) {
            return (snap.data() as Task).title;
        }
        return 'Unknown Task';
    } catch {
        return 'Unknown Task';
    }
}

export const taskService = {
  getAllTasks: async (): Promise<Task[]> => {
    try {
      const q = query(collection(db, COLLECTION_NAME));
      const querySnapshot = await getDocs(q);
      
      const tasks: Task[] = [];
      querySnapshot.forEach((doc) => {
        tasks.push(doc.data() as Task);
      });
      
      return tasks;
    } catch (error) {
      console.error("Error fetching tasks from Firestore:", error);
      return [];
    }
  },

  createTask: async (task: Task): Promise<Task> => {
    const newTask = { 
      ...task, 
      createdAt: Date.now(), 
      updatedAt: Date.now() 
    };
    
    try {
      await setDoc(doc(db, COLLECTION_NAME, newTask.id), newTask);
      
      // Log Activity
      logActivity('CREATE', newTask.id, newTask.title).catch(e => console.error("Log failed", e));
      
      return newTask;
    } catch (error) {
      console.error("Error creating task in Firestore:", error);
      throw error;
    }
  },

  updateTask: async (updatedTask: Task): Promise<Task> => {
    try {
      const taskRef = doc(db, COLLECTION_NAME, updatedTask.id);
      
      // 1. Fetch previous data for comparison
      const prevSnap = await getDoc(taskRef);
      const prevTask = prevSnap.exists() ? prevSnap.data() as Task : null;

      const newVersion = { ...updatedTask, updatedAt: Date.now() };
      await updateDoc(taskRef, newVersion);
      
      // 2. Compare and Log
      if (prevTask) {
          (async () => {
              const changes: ActivityChange[] = [];
              const detailsList: string[] = [];

              // Priority Change
              if (prevTask.priority !== updatedTask.priority) {
                  changes.push({ field: 'priority', oldValue: prevTask.priority, newValue: updatedTask.priority });
                  detailsList.push(`Priority changed`);
              }
              
              // Due Date Change
              if (prevTask.dueDate !== updatedTask.dueDate) {
                  const oldDate = prevTask.dueDate ? prevTask.dueDate.split('T')[0] : 'None';
                  const newDate = updatedTask.dueDate ? updatedTask.dueDate.split('T')[0] : 'None';
                  changes.push({ field: 'dueDate', oldValue: oldDate, newValue: newDate });
                  detailsList.push(`Due date changed`);
              }

              // Tags Change
              const prevTags = prevTask.tags || [];
              const newTags = updatedTask.tags || [];
              const isTagsChanged = prevTags.length !== newTags.length || !prevTags.every(t => newTags.includes(t));
              
              if (isTagsChanged) {
                  changes.push({ field: 'tags', oldValue: prevTags, newValue: newTags });
                  detailsList.push(`Tags updated`);
              }

              // Title Change
              if (prevTask.title !== updatedTask.title) {
                  changes.push({ field: 'title', oldValue: prevTask.title, newValue: updatedTask.title });
                  detailsList.push(`Title changed`);
              }
              
              // Description Change (optional to log, maybe just flag it changed)
              if (prevTask.description !== updatedTask.description) {
                   changes.push({ field: 'description', oldValue: '...', newValue: '...' }); 
                   detailsList.push(`Description updated`);
              }
              
              // Status Change (if updated via edit modal)
              if (prevTask.status !== updatedTask.status) {
                  changes.push({ field: 'status', oldValue: prevTask.status, newValue: updatedTask.status });
                  detailsList.push(`Status changed`);
              }

              if (changes.length > 0) {
                  await logActivity(
                      'UPDATE', 
                      updatedTask.id, 
                      updatedTask.title, 
                      detailsList.join(', '), 
                      changes
                  );
              }

          })().catch(e => console.error("Async log failed", e));

      } else {
          // Fallback
          logActivity('UPDATE', updatedTask.id, updatedTask.title, 'Task updated').catch(e => console.error("Log failed", e));
      }

      return newVersion;
    } catch (error) {
      console.error("Error updating task in Firestore:", error);
      throw error;
    }
  },

  deleteTask: async (taskId: string): Promise<void> => {
    const title = await getTaskTitle(taskId);

    try {
      await deleteDoc(doc(db, COLLECTION_NAME, taskId));
      
      // Changed: Added details "Permanently deleted"
      logActivity('DELETE', taskId, title, "Permanently deleted").catch(e => console.error("Log failed", e));
    } catch (error) {
      console.error("Error deleting task from Firestore:", error);
      throw error;
    }
  },

  updateStatus: async (taskId: string, status: TaskStatus): Promise<Task> => {
    try {
      const taskRef = doc(db, COLLECTION_NAME, taskId);
      
      const prevSnap = await getDoc(taskRef);
      const prevTask = prevSnap.exists() ? prevSnap.data() as Task : null;
      const prevStatus = prevTask ? prevTask.status : 'Unknown';

      const updateData = { 
        status: status,
        updatedAt: Date.now()
      };
      await updateDoc(taskRef, updateData);
      
      getTaskTitle(taskId).then(title => {
           // Customize log message based on status
           let detailMsg = `Status changed`;
           if (status === TaskStatus.DELETED) detailMsg = `Moved to Trash`;
           if (status === TaskStatus.ARCHIVED) detailMsg = `Archived`;

           logActivity(
               'STATUS_CHANGE', 
               taskId, 
               title, 
               detailMsg,
               [{ field: 'status', oldValue: prevStatus, newValue: status }]
            ).catch(err => console.error("Log failed", err));
      });

      return { id: taskId, ...updateData } as Task;
    } catch (error) {
      console.error("Error updating status in Firestore:", error);
      throw error;
    }
  },

  exportTasks: async (): Promise<void> => {
    const tasks = await taskService.getAllTasks();
    const dataStr = JSON.stringify(tasks, null, 2);
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `baro-ai-tasks-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  },

  getActivityLogs: async (limitCount = 50): Promise<ActivityLog[]> => {
    try {
        const q = query(
            collection(db, LOG_COLLECTION),
            limit(limitCount)
        );
        const querySnapshot = await getDocs(q);
        const logs: ActivityLog[] = [];
        querySnapshot.forEach((doc) => {
            const data = doc.data();
            let logDate = new Date();
            try {
                if (data.timestamp) {
                    if (typeof data.timestamp.toDate === 'function') {
                        logDate = data.timestamp.toDate();
                    } else if (data.timestamp instanceof Date) {
                        logDate = data.timestamp;
                    } else if (typeof data.timestamp === 'number' || typeof data.timestamp === 'string') {
                        const parsed = new Date(data.timestamp);
                        if (!isNaN(parsed.getTime())) {
                            logDate = parsed;
                        }
                    }
                }
            } catch (e) {
                console.warn('Date parsing error for log:', doc.id, e);
            }

            logs.push({
                id: doc.id,
                ...data,
                timestamp: logDate
            } as ActivityLog);
        });

        logs.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
        return logs;
    } catch (error) {
        console.error("Error fetching activity logs:", error);
        return [];
    }
  }
};
