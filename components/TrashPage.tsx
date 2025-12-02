import React, { useState, useEffect } from 'react';
import { Task, TaskStatus } from '../types';
import { taskService } from '../services/taskService';
import { getAllUsers } from '../services/authService';
import { Archive, RotateCcw, XCircle, Trash2 } from './Icons';
import { TaskCard } from './TaskCard';

type TabType = 'ARCHIVED' | 'DELETED';

export const TrashPage: React.FC = () => {
  const [deletedTasks, setDeletedTasks] = useState<Task[]>([]);
  const [archivedTasks, setArchivedTasks] = useState<Task[]>([]);
  const [activeTab, setActiveTab] = useState<TabType>('ARCHIVED');
  const [usersMap, setUsersMap] = useState<Record<string, string>>({});

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const [allTasks, allUsers] = await Promise.all([
        taskService.getAllTasks(),
        getAllUsers()
    ]);
    
    setDeletedTasks(allTasks.filter(t => t.status === TaskStatus.DELETED));
    setArchivedTasks(allTasks.filter(t => t.status === TaskStatus.ARCHIVED));

    // Map Users
    const map: Record<string, string> = {};
    allUsers.forEach(u => {
        if (u.uid) map[u.uid] = u.name || u.email.split('@')[0];
    });
    setUsersMap(map);
  };

  const handleRestore = async (taskId: string) => {
    try {
        await taskService.updateStatus(taskId, TaskStatus.REQUESTED); // Restore to REQUESTED
        if (activeTab === 'DELETED') {
            setDeletedTasks(prev => prev.filter(t => t.id !== taskId));
        } else {
            setArchivedTasks(prev => prev.filter(t => t.id !== taskId));
        }
    } catch (e) {
        console.error("Failed to restore task", e);
    }
  };

  const handlePermanentDelete = async (taskId: string) => {
     try {
        await taskService.deleteTask(taskId);
        if (activeTab === 'DELETED') {
            setDeletedTasks(prev => prev.filter(t => t.id !== taskId));
        } else {
            setArchivedTasks(prev => prev.filter(t => t.id !== taskId));
        }
    } catch (e) {
        console.error("Failed to permanently delete task", e);
    }
  };

  const currentTasks = activeTab === 'ARCHIVED' ? archivedTasks : deletedTasks;

  return (
    <div className="flex-1 overflow-y-auto p-8 pt-4">
      <header className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight flex items-center gap-2">
            <Archive className="w-6 h-6 text-gray-400" />
            <span>보관함</span>
        </h1>
        <p className="text-sm text-gray-500 mt-1">삭제 또는 아카이빙된 업무를 확인하고 복구할 수 있습니다.</p>
        
        {/* Custom Tabs */}
        <div className="flex items-center gap-2 mt-6 bg-gray-100/50 p-1 rounded-xl w-fit border border-gray-100">
            <button
                onClick={() => setActiveTab('ARCHIVED')}
                className={`
                    px-4 py-2 rounded-lg text-sm font-bold transition-all duration-200 flex items-center gap-2
                    ${activeTab === 'ARCHIVED' 
                        ? 'bg-white text-blue-600 shadow-sm ring-1 ring-black/5' 
                        : 'text-gray-500 hover:text-gray-700 hover:bg-gray-200/50'}
                `}
            >
                <Archive className={`w-4 h-4 ${activeTab === 'ARCHIVED' ? 'text-blue-500' : 'text-gray-400'}`} />
                보관됨
                <span className={`
                    ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] 
                    ${activeTab === 'ARCHIVED' ? 'bg-blue-50 text-blue-600' : 'bg-gray-200 text-gray-500'}
                `}>
                    {archivedTasks.length}
                </span>
            </button>
            <button
                onClick={() => setActiveTab('DELETED')}
                className={`
                    px-4 py-2 rounded-lg text-sm font-bold transition-all duration-200 flex items-center gap-2
                    ${activeTab === 'DELETED' 
                        ? 'bg-white text-red-600 shadow-sm ring-1 ring-black/5' 
                        : 'text-gray-500 hover:text-gray-700 hover:bg-gray-200/50'}
                `}
            >
                <Trash2 className={`w-4 h-4 ${activeTab === 'DELETED' ? 'text-red-500' : 'text-gray-400'}`} />
                삭제
                <span className={`
                    ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] 
                    ${activeTab === 'DELETED' ? 'bg-red-50 text-red-600' : 'bg-gray-200 text-gray-500'}
                `}>
                    {deletedTasks.length}
                </span>
            </button>
        </div>
      </header>

      {currentTasks.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-[50vh] text-gray-400 border-2 border-dashed border-gray-200 rounded-3xl bg-gray-50/50">
           {activeTab === 'ARCHIVED' ? <Archive className="w-16 h-16 mb-4 opacity-20" /> : <Trash2 className="w-16 h-16 mb-4 opacity-20" />}
           <h3 className="text-lg font-medium text-gray-500">
               {activeTab === 'ARCHIVED' ? '아카이빙된 업무가 없습니다' : '휴지통이 비어있습니다'}
           </h3>
           <p className="text-sm text-gray-400 mt-2">
               {activeTab === 'ARCHIVED' ? '완료된 업무를 보관함에 저장해보세요.' : '삭제된 업무가 여기에 표시됩니다.'}
           </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {currentTasks.map((task, index) => (
            <div key={task.id} className="relative group">
                {/* Render TaskCard - Disable interactions */}
                <div className="pointer-events-none">
                    <TaskCard 
                        task={task}
                        creatorName={usersMap[task.createdBy || task.assigneeId || ''] || 'U'}
                        draggedTaskId={null}
                        onClick={() => {}}
                        onDragStart={() => {}}
                        onDragEnd={() => {}}
                        onDelete={() => {}}
                        index={index}
                    />
                </div>

                {/* Overlay Actions */}
                <div className="absolute inset-0 bg-white/90 backdrop-blur-[1px] opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-3 z-10 rounded-xl border border-gray-200">
                    <button 
                        onClick={() => handleRestore(task.id)}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-600 rounded-lg font-bold text-xs hover:bg-blue-100 transition-colors shadow-sm border border-blue-100 w-32 justify-center"
                    >
                        <RotateCcw className="w-3.5 h-3.5" />
                        복구하기
                    </button>
                    
                    {/* Only show delete button if NOT in ARCHIVED tab */}
                    {activeTab !== 'ARCHIVED' && (
                        <button 
                            onClick={() => {
                                if(window.confirm('정말로 영구 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.')) {
                                    handlePermanentDelete(task.id);
                                }
                            }}
                            className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-lg font-bold text-xs hover:bg-red-100 transition-colors shadow-sm border border-red-100 w-32 justify-center"
                        >
                            <XCircle className="w-3.5 h-3.5" />
                            영구 삭제
                        </button>
                    )}
                </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default TrashPage;
