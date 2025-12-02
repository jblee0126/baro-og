import React, { useState, useMemo } from 'react';
import { Task, TaskStatus, Priority } from '../types';
import { KANBAN_COLUMNS } from '../constants';
import { getSortedAndFilteredTasks, SortOption } from '../utils/taskHelpers';
import { KanbanToolbar } from './KanbanToolbar';
import { KanbanColumn } from './KanbanColumn';
import { AlertTriangle, Archive } from './Icons';
import { useAuth } from '../contexts/AuthContext';

interface KanbanProps {
  tasks: Task[];
  usersMap: Record<string, { name: string; photoURL?: string; division?: string; team?: string }>;
  onTaskClick: (task: Task) => void;
  onStatusChange: (taskId: string, newStatus: TaskStatus) => void;
  onDeleteTask: (taskId: string) => void;
}

export const KanbanBoard: React.FC<KanbanProps> = ({
  tasks,
  usersMap,
  onTaskClick,
  onStatusChange,
  onDeleteTask,
}) => {
  const { user } = useAuth();
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<TaskStatus | null>(null);
  const [taskToDelete, setTaskToDelete] = useState<string | null>(null);
  const [taskToArchive, setTaskToArchive] = useState<string | null>(null);

  // Filter & Sort State
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPriority, setFilterPriority] = useState<Priority | 'ALL'>('ALL');
  const [onlyMyTasks, setOnlyMyTasks] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('NONE');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  
  // Organization Filter State
  const [filterDivision, setFilterDivision] = useState('');
  const [filterTeam, setFilterTeam] = useState('');

  // Extract all unique tags from tasks
  const availableTags = useMemo(() => {
    const tags = new Set<string>();
    
    tasks.forEach(task => {
        const taskTags = task.tags;
        if (taskTags && Array.isArray(taskTags) && taskTags.length > 0) {
            taskTags.forEach(tag => {
                if (typeof tag === 'string' && tag.trim() !== '') {
                    tags.add(tag.trim());
                }
            });
        }
    });
    
    return Array.from(tags).sort();
  }, [tasks]);

  // --- Smart Logic using Utility ---
  const processedTasks = useMemo(() => {
    return getSortedAndFilteredTasks(
      tasks,
      {
        query: searchQuery,
        priority: filterPriority,
        onlyMyTasks,
        currentUserId: user ? user.uid : undefined,
        selectedTags,
        filterDivision,
        filterTeam,
        usersMap, // Pass usersMap for org filtering
      },
      sortBy
    );
  }, [tasks, searchQuery, filterPriority, onlyMyTasks, sortBy, user, selectedTags, filterDivision, filterTeam, usersMap]);

  // Drag Handlers
  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    setDraggedTaskId(taskId);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', taskId);
    const el = e.target as HTMLElement;
    setTimeout(() => el.classList.add('opacity-50', 'scale-95', 'grayscale'), 0);
  };

  const handleDragEnd = (e: React.DragEvent) => {
    setDraggedTaskId(null);
    setDragOverColumn(null);
    const el = e.target as HTMLElement;
    el.classList.remove('opacity-50', 'scale-95', 'grayscale');
  };

  const handleDragOver = (e: React.DragEvent, status: TaskStatus) => {
    e.preventDefault();
    if (dragOverColumn !== status) setDragOverColumn(status);
  };

  const handleDragLeave = () => {
    setDragOverColumn(null);
  };

  const handleDrop = (e: React.DragEvent, status: TaskStatus) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain');
    
    if (taskId) {
        onStatusChange(taskId, status);
    }
    
    setDragOverColumn(null);
    setDraggedTaskId(null);
  };

  const confirmDelete = () => {
    if (taskToDelete) {
      onDeleteTask(taskToDelete);
      setTaskToDelete(null);
    }
  };

  const confirmArchive = () => {
      if (taskToArchive) {
          onStatusChange(taskToArchive, TaskStatus.ARCHIVED);
          setTaskToArchive(null);
      }
  };


  return (
    <div className="flex flex-col h-full relative">
      {/* --- Smart Toolbar --- */}
      <KanbanToolbar
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        onlyMyTasks={onlyMyTasks}
        setOnlyMyTasks={setOnlyMyTasks}
        filterPriority={filterPriority}
        setFilterPriority={setFilterPriority}
        sortBy={sortBy}
        setSortBy={setSortBy}
        availableTags={availableTags}
        selectedTags={selectedTags}   
        setSelectedTags={setSelectedTags}
        filterDivision={filterDivision}
        setFilterDivision={setFilterDivision}
        filterTeam={filterTeam}
        setFilterTeam={setFilterTeam}
      />

      {/* --- Kanban Columns (Dynamic Rendering) --- */}
      <div className="flex gap-8 h-full min-w-max pb-4 flex-1 overflow-x-auto custom-scrollbar px-2">
        {KANBAN_COLUMNS.map((col) => {
          const colTasks = processedTasks.filter((t) => t.status === col.id);

          return (
            <KanbanColumn
              key={col.id}
              id={col.id}
              label={col.label}
              dotColor={col.dotColor}
              tasks={colTasks}
              usersMap={usersMap} 
              draggedTaskId={draggedTaskId}
              dragOverColumn={dragOverColumn}
              onTaskClick={onTaskClick}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onDeleteTask={setTaskToDelete}
              onArchiveTask={setTaskToArchive} 
            />
          );
        })}
      </div>

      {/* Delete Confirmation Modal ... */}
       {taskToDelete && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/20 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6 w-full max-w-sm transform transition-all scale-100 animate-in zoom-in-95 duration-200">
            <div className="flex flex-col items-center text-center gap-4">
              <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center text-red-500 ring-4 ring-red-50/50">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-gray-900">업무 삭제</h3>
                <p className="text-sm text-gray-500">
                  정말 이 업무를 삭제하시겠습니까?
                </p>
              </div>
              <div className="flex gap-3 w-full mt-2">
                <button
                  onClick={() => setTaskToDelete(null)}
                  className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors"
                >
                  취소
                </button>
                <button
                  onClick={confirmDelete}
                  className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium text-white bg-red-500 hover:bg-red-600 shadow-sm shadow-red-200 transition-colors"
                >
                  삭제하기
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Archive Confirmation Modal */}
      {taskToArchive && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/20 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6 w-full max-w-sm transform transition-all scale-100 animate-in zoom-in-95 duration-200">
            <div className="flex flex-col items-center text-center gap-4">
              <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center text-blue-500 ring-4 ring-blue-50/50">
                <Archive className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-gray-900">업무 아카이빙</h3>
                <p className="text-sm text-gray-500">
                  정말 이 업무를 아카이빙하시겠습니까?
                </p>
              </div>
              <div className="flex gap-3 w-full mt-2">
                <button
                  onClick={() => setTaskToArchive(null)}
                  className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors"
                >
                  취소
                </button>
                <button
                  onClick={confirmArchive}
                  className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium text-white bg-blue-500 hover:bg-blue-600 shadow-sm shadow-blue-200 transition-colors"
                >
                  아카이빙
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
