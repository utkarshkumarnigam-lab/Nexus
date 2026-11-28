import React from 'react';
import { Edit3, Trash2, AlertCircle, ChevronDown } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { PriorityBadge } from '@/components/ui/Badge';
import { useDashboardStore, useToastStore } from '@/stores';
import { getDaysUntil, formatDate, cn } from '@/utils';
import type { Task, TaskStatus } from '@/types';

interface TaskRowProps {
  task: Task;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
}

const STATUS_OPTIONS: { value: TaskStatus; label: string }[] = [
  { value: 'todo', label: 'To Do' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'review', label: 'In Review' },
  { value: 'done', label: 'Completed' },
];

export const TaskRow: React.FC<TaskRowProps> = ({ task, onEdit, onDelete }) => {
  const { updateTask } = useDashboardStore();
  const { showToast } = useToastStore();
  const daysUntil = task.dueDate ? getDaysUntil(task.dueDate) : null;
  const isOverdue = daysUntil !== null && daysUntil < 0 && task.status !== 'done';
  const isDueSoon = daysUntil !== null && daysUntil >= 0 && daysUntil <= 2 && task.status !== 'done';

  const handleStatusChange = (newStatus: TaskStatus) => {
    updateTask(task.id, { status: newStatus });
    showToast(`Task status updated to "${STATUS_OPTIONS.find(s => s.value === newStatus)?.label}"`, 'success');
  };

  return (
    <tr className="border-b border-[var(--border)] hover:bg-[var(--surface-el)] transition-colors group">
      {/* Title + Description */}
      <td className="px-4 py-3">
        <div className="flex items-start gap-2">
          {isOverdue && (
            <AlertCircle size={13} className="text-[var(--danger)] mt-0.5 shrink-0" />
          )}
          <div className="min-w-0">
            <p className="text-sm font-medium text-[var(--txt)] truncate max-w-[260px]" title={task.title}>
              {task.title}
            </p>
            {task.description && (
              <p className="text-xs text-[var(--txt-m)] truncate max-w-[260px] mt-0.5" title={task.description}>
                {task.description}
              </p>
            )}
          </div>
        </div>
      </td>

      {/* Project — hidden on small screens */}
      <td className="px-4 py-3 hidden md:table-cell">
        <span className="text-xs text-[var(--accent)] font-medium truncate max-w-[140px] block" title={task.projectName}>
          {task.projectName}
        </span>
      </td>

      {/* Assignee */}
      <td className="px-4 py-3 hidden lg:table-cell">
        <div className="flex items-center gap-2">
          <Avatar name={task.assignee.name} size="xs" />
          <span className="text-xs text-[var(--txt-2)] truncate max-w-[100px]">{task.assignee.name}</span>
        </div>
      </td>

      {/* Priority */}
      <td className="px-4 py-3 hidden sm:table-cell">
        <PriorityBadge priority={task.priority} size="sm" />
      </td>

      {/* Status — inline select */}
      <td className="px-4 py-3">
        <div className="relative inline-block">
          <select
            value={task.status}
            onChange={(e) => handleStatusChange(e.target.value as TaskStatus)}
            className={cn(
              'appearance-none pr-6 pl-2 py-1 rounded-full text-[10px] font-medium cursor-pointer',
              'border outline-none transition-colors',
              task.status === 'todo' && 'bg-[var(--surface-el)] text-[var(--txt-2)] border-[var(--border)]',
              task.status === 'in_progress' && 'bg-[var(--accent-s)] text-[var(--accent)] border-[var(--accent)]/20',
              task.status === 'review' && 'bg-[#1c1407] text-[var(--warning)] border-[var(--warning)]/20',
              task.status === 'done' && 'bg-[#052e16] text-[var(--success)] border-[var(--success)]/20'
            )}
            aria-label="Change task status"
          >
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          <ChevronDown size={10} className="absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none text-current opacity-60" />
        </div>
      </td>

      {/* Due Date */}
      <td className="px-4 py-3 hidden sm:table-cell">
        {task.dueDate ? (
          <span className={cn(
            'text-xs font-medium',
            isOverdue && 'text-[var(--danger)]',
            isDueSoon && !isOverdue && 'text-[var(--warning)]',
            !isOverdue && !isDueSoon && 'text-[var(--txt-m)]'
          )}>
            {isOverdue
              ? `${Math.abs(daysUntil!)}d overdue`
              : daysUntil === 0 ? 'Today'
              : daysUntil === 1 ? 'Tomorrow'
              : formatDate(task.dueDate)}
          </span>
        ) : (
          <span className="text-xs text-[var(--txt-m)]">—</span>
        )}
      </td>

      {/* Actions */}
      <td className="px-4 py-3">
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={() => onEdit(task.id)}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--txt-m)] hover:text-[var(--accent)] hover:bg-[var(--accent-s)] transition-colors"
            aria-label="Edit task"
          >
            <Edit3 size={13} />
          </button>
          <button
            onClick={() => onDelete(task.id)}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--txt-m)] hover:text-[var(--danger)] hover:bg-[#1c0505] transition-colors"
            aria-label="Delete task"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </td>
    </tr>
  );
};
