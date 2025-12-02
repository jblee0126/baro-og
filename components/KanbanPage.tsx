import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { taskService } from '../services/taskService';
import { getAllUsers } from '../services/authService';
import { Task, TaskStatus } from '../types';
import { KanbanBoard } from './Kanban';
import { AIModal } from './AIModal';
import { Plus } from './Icons';
import { UI_TEXTS } from '../constants';

const KanbanPage: React.FC = () => {
    const { user } = useAuth();
    const [tasks, setTasks] = useState<Task[]>([]);
    const [usersMap, setUsersMap] = useState<Record<string, { name: string; photoURL?: string; division?: string; team?: string }>>({});
    const [selectedTask, setSelectedTask] = useState<Task | null>(null);
    const [isAIModalOpen, setIsAIModalOpen] = useState(false);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const [fetchedTasks, fetchedUsers] = await Promise.all([
                taskService.getAllTasks(),
                getAllUsers()
            ]);
            setTasks(fetchedTasks);

            // Create UID -> User Info map
            const map: Record<string, { name: string; photoURL?: string; division?: string; team?: string }> = {};
            fetchedUsers.forEach(u => {
                if (u.uid) {
                    map[u.uid] = {
                        name: u.name || u.email.split('@')[0],
                        photoURL: u.photoURL || undefined,
                        // Include division and team info
                        division: u.division,
                        team: u.team
                    };
                }
            });
            setUsersMap(map);
        } catch (error) {
            console.error("Failed to load data", error);
        }
    };

    const loadTasks = async () => {
        const fetchedTasks = await taskService.getAllTasks();
        setTasks(fetchedTasks);
    };

    const handleCreateTask = async (newTask: Task) => {
        if (!user) return;
        
        try {
            const taskToCreate = { ...newTask, createdBy: user.uid };
            await taskService.createTask(taskToCreate);
            await loadTasks();
            setIsAIModalOpen(false);
        } catch (error) {
            console.error("Failed to create task", error);
        }
    };

    const handleUpdateTask = async (updatedTask: Task) => {
        try {
            await taskService.updateTask(updatedTask);
            setTasks(prev => prev.map(t => t.id === updatedTask.id ? updatedTask : t));
        } catch (error) {
            console.error("Failed to update task", error);
        }
    };

    const handleDeleteTask = async (taskId: string) => {
        try {
            // Soft delete: Move to trash by updating status to DELETED
            await taskService.updateStatus(taskId, TaskStatus.DELETED);
            // Remove from local state (Kanban board)
            setTasks(prev => prev.filter(t => t.id !== taskId));
            setIsAIModalOpen(false);
        } catch (error) {
             console.error("Failed to delete task (move to trash)", error);
        }
    };

    const handleStatusChange = async (taskId: string, newStatus: TaskStatus) => {
        try {
            await taskService.updateStatus(taskId, newStatus);
            setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: newStatus } : t));
        } catch (error) {
             console.error("Failed to update status", error);
        }
    };

    const openNewTaskModal = () => {
        if (!user) return;
        
        const today = new Date();
        const nextWeek = new Date(today);
        nextWeek.setDate(today.getDate() + 7);

        const newTask: Task = {
            id: `task-${Date.now()}`,
            title: UI_TEXTS.NEW_TASK_TITLE,
            description: '',
            product: 'GENERAL',
            type: 'TASK',
            priority: 'MEDIUM',
            status: TaskStatus.REQUESTED,
            dueDate: nextWeek.toISOString(),
            assigneeId: user.uid,
            requesterId: user.uid,
            createdBy: user.uid,
            subtasks: []
        } as unknown as Task;

        setSelectedTask(newTask);
        setIsAIModalOpen(true);
    };

    const openTaskDetail = (task: Task) => {
        setSelectedTask(task);
        setIsAIModalOpen(true);
    };

    return (
        <div className="h-full flex flex-col p-8 pt-20 overflow-hidden">
             <div className="flex justify-between items-center mb-8 shrink-0">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Task Board</h1>
                    <p className="text-gray-500 mt-1">Manage your team's tasks and workflow</p>
                </div>
                <button
                    onClick={openNewTaskModal}
                    className="flex items-center gap-2 bg-gray-900 hover:bg-black text-white px-6 py-3 rounded-xl font-bold transition-all shadow-lg hover:shadow-xl active:scale-95"
                >
                    <Plus className="w-5 h-5" />
                    <span>새 업무 생성</span>
                </button>
            </div>

            {/* Changed: Removed overflow-x-auto from here to move it inside KanbanBoard */}
            <div className="flex-1 overflow-hidden">
                <KanbanBoard 
                    tasks={tasks}
                    usersMap={usersMap} // Pass usersMap
                    onTaskClick={openTaskDetail}
                    onStatusChange={handleStatusChange}
                    onDeleteTask={handleDeleteTask}
                />
            </div>

            {selectedTask && (
                <AIModal
                    task={selectedTask}
                    isOpen={isAIModalOpen}
                    onClose={() => setIsAIModalOpen(false)}
                    onUpdateTask={handleUpdateTask}
                    onCreateTask={handleCreateTask}
                    onDeleteTask={handleDeleteTask}
                />
            )}
        </div>
    );
};

export default KanbanPage;
