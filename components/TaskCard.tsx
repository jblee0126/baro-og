import React from 'react';
import { Task, Priority } from '../types';
import { AlertCircle, Calendar, Trash2, Archive } from './Icons';
import { formatDate } from '../utils/formatters';

interface TaskCardProps {
  task: Task;
  creatorName: string; 
  creatorPhotoURL?: string; // Added creatorPhotoURL prop
  draggedTaskId: string | null;
  onClick: (task: Task) => void;
  onDragStart: (e: React.DragEvent, taskId: string) => void;
  onDragEnd: (e: React.DragEvent) => void;
  onDelete: (taskId: string) => void;
  onArchive?: (taskId: string) => void; 
  index: number;
}

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  creatorName,
  creatorPhotoURL,
  draggedTaskId,
  onClick,
  onDragStart,
  onDragEnd,
  onDelete,
  onArchive, 
  index,
}) => {
  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, task.id)}
      onDragEnd={onDragEnd}
      className={`clean-card rounded-xl cursor-grab active:cursor-grabbing group relative bg-white transition-all duration-300 flex flex-col overflow-hidden
          ${draggedTaskId === task.id ? 'shadow-none' : 'hover:translate-y-[-2px] hover:shadow-md'}
      `}
      style={{
        animationDelay: `${index * 50}ms`,
      }}
      onClick={() => onClick(task)}
    >
      {/* Card Content - Compact Padding */}
      <div className="p-3">
        {/* Header: Priority & Delete */}
        <div className="flex justify-between items-center mb-1.5">
          <span
            className={`text-[9px] font-bold px-1.5 py-0.5 rounded select-none flex items-center gap-1 tracking-tight
                  ${
                    task.priority === Priority.HIGH
                      ? 'bg-red-50 text-red-600'
                      : task.priority === Priority.MEDIUM
                      ? 'bg-orange-50 text-orange-600'
                      : 'bg-green-50 text-green-600'
                  }`}
          >
            {task.priority === Priority.HIGH && <AlertCircle className="w-2.5 h-2.5" />}
            {task.priority === Priority.HIGH
              ? '높음'
              : task.priority === Priority.MEDIUM
              ? '중간'
              : '낮음'}
          </span>
          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            {onArchive && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onArchive(task.id);
                }}
                className="text-gray-300 hover:text-blue-500 transition-colors p-0.5 rounded-full hover:bg-blue-50"
                title="아카이빙"
              >
                <Archive className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete(task.id);
              }}
              className="text-gray-300 hover:text-red-500 transition-colors p-0.5 rounded-full hover:bg-red-50"
              title="삭제"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Title & Description */}
        <h4 className="text-gray-800 font-semibold text-xs mb-1 leading-snug group-hover:text-blue-600 transition-colors select-none truncate">
          {task.title}
        </h4>
        <p className="text-gray-500 text-[10px] line-clamp-1 mb-2 font-normal select-none leading-relaxed h-4">
          {task.description || '설명 없음'}
        </p>

        {/* Tags - Added Section */}
        {task.tags && task.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-2">
            {task.tags.map((tag, i) => (
              <span key={i} className="text-[9px] px-1.5 py-0.5 bg-gray-100 text-gray-500 rounded-md font-medium select-none">
                #{tag}
              </span>
            ))}
          </div>
        )}

        {/* Footer: Dates & Avatar */}
        <div className="flex items-center justify-between pt-1.5 border-t border-gray-50">
          {/* Left: Due Date */}
          <div className="flex items-center gap-1 text-[9px]" title="마감일">
             <Calendar className={`w-2.5 h-2.5 ${new Date(task.dueDate) < new Date() ? 'text-red-500' : 'text-gray-400'}`} />
             <span className={`${new Date(task.dueDate) < new Date() ? 'text-red-500 font-medium' : 'text-gray-500'}`}>
                {formatDate(task.dueDate)}
             </span>
          </div>

          {/* Right: Creator Name & Avatar */}
          <div className="flex items-center gap-1.5 flex-shrink-0 max-w-[50%]" title={`작성자: ${creatorName}`}>
            <span className="text-[9px] text-gray-400 font-medium truncate text-right">
                {creatorName}
            </span>
            {/* Avatar Logic */}
            {creatorPhotoURL ? (
                <img 
                    src={creatorPhotoURL} 
                    alt={creatorName} 
                    className="w-4 h-4 rounded-full object-cover border border-white shadow-sm flex-shrink-0"
                    onError={(e) => {
                         e.currentTarget.style.display='none';
                         e.currentTarget.nextElementSibling?.classList.remove('hidden');
                    }}
                />
            ) : null}
            <div className={`w-4 h-4 rounded-full bg-gray-100 flex items-center justify-center text-[8px] font-bold text-gray-500 border border-white shadow-sm flex-shrink-0 ${creatorPhotoURL ? 'hidden' : ''}`}>
                {creatorName.charAt(0).toUpperCase()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
