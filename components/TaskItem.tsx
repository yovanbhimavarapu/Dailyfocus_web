import React from 'react';
import { Task, Priority } from '../types';
import { Check, Trash2, Undo2 } from 'lucide-react';
import { PRIORITY_WEIGHTS } from '../constants';

interface TaskItemProps {
  task: Task;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

export const TaskItem: React.FC<TaskItemProps> = ({ task, onToggle, onDelete }) => {
  
  const getPriorityBadge = (p: Priority) => {
    switch (p) {
      case Priority.HIGH: return <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400">HIGH</span>;
      case Priority.MEDIUM: return <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">MED</span>;
      default: return null;
    }
  };

  return (
    <div 
      className={`
        group flex items-center gap-3 p-3 rounded-xl bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 shadow-sm transition-all hover:shadow-md
        ${task.completed ? 'opacity-60' : 'opacity-100'}
      `}
    >
      {/* Custom Checkbox */}
      <button
        onClick={() => onToggle(task.id)}
        className={`
          flex-shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors
          ${task.completed 
            ? 'bg-slate-900 border-slate-900 dark:bg-slate-100 dark:border-slate-100' 
            : 'border-slate-300 dark:border-slate-600 hover:border-slate-400'
          }
        `}
      >
        {task.completed && (
          <Check className="w-3.5 h-3.5 text-white dark:text-slate-900" strokeWidth={3} />
        )}
      </button>

      {/* Color Indicator */}
      <div 
        className="w-1 h-8 rounded-full flex-shrink-0" 
        style={{ backgroundColor: task.color }}
      />

      {/* Content */}
      <div className="flex-1 min-w-0 flex flex-col justify-center">
        <div className={`text-sm font-medium truncate transition-all ${task.completed ? 'line-through text-slate-500' : 'text-slate-900 dark:text-slate-100'}`}>
          {task.text}
        </div>
        <div className="flex gap-2 mt-1">
          {getPriorityBadge(task.priority)}
        </div>
      </div>

      {/* Actions */}
      <button 
        onClick={() => onDelete(task.id)}
        className="opacity-0 group-hover:opacity-100 p-2 text-slate-400 hover:text-red-500 transition-all focus:opacity-100"
        aria-label="Delete task"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  );
};