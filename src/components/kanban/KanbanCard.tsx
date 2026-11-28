import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Calendar, AlertCircle, Pencil, Trash2, GripVertical } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { PriorityBadge } from '@/components/ui/Badge';
import { cn, formatDate } from '@/utils';
import type { Task } from '@/types';

interface KanbanCardProps {
  task: Task;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onClick: (id: string) => void;
  isOverlay?: boolean;
}

const PRIORITY_LEFT_BORDER: Record<Task['priority'], string> = {
  low: 'border-l-[var(--border)]',
  medium: 'border-l-[var(--warning)]',
  high: 'border-l-[var(--danger)]',
  critical: 'border-l-[var(--danger)]',
};

export const KanbanCard: React.FC<KanbanCardProps> = ({
  task,
  onEdit,
  onDelete,
  onClick,
  isOverlay = false,
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dueDate = task.dueDate ? new Date(task.dueDate) : null;
  if (dueDate) dueDate.setHours(0, 0, 0, 0);
  const isOverdue = dueDate !== null && task.status !== 'done' && dueDate < today;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'group relative bg-[var(--surface)] border border-[var(--border)] rounded-xl',
        'border-l-4 shadow-sm transition-all duration-150',
        'hover:border-[var(--border-sub)] hover:shadow-md',
        PRIORITY_LEFT_BORDER[task.priority],
        isDragging && !isOverlay && 'opacity-40 scale-[0.98]',
        isOverlay && 'shadow-2xl ring-2 ring-[var(--accent)]/30 rotate-1 cursor-grabbing',
        !isOverlay && 'cursor-grab active:cursor-grabbing',
      )}
    >
      {/* Drag handle + action buttons */}
      <div className="flex items-start gap-2 p-3 pb-0">
        <button
          className={cn(
            'shrink-0 mt-0.5 text-[var(--txt-m)] opacity-0 group-hover:opacity-100 transition-opacity',
            'hover:text-[var(--txt)] cursor-grab active:cursor-grabbing touch-none'
          )}
          aria-label="Drag task"
          {...attributes}
          {...listeners}
        >
          <GripVertical size={14} />
        </button>

        {/* Card body — click to open edit */}
        <button
          className="flex-1 text-left min-w-0"
          onClick={() => onClick(task.id)}
          aria-label={`Edit task: ${task.title}`}
        >
          <p className="text-sm font-medium text-[var(--txt)] leading-snug line-clamp-2 pr-1">
            {task.title}
          </p>
        </button>

        {/* Action buttons */}
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
          <button
            onClick={(e) => { e.stopPropagation(); onEdit(task.id); }}
            className="w-6 h-6 rounded flex items-center justify-center text-[var(--txt-m)] hover:text-[var(--accent)] hover:bg-[var(--accent-s)] transition-colors"
            aria-label="Edit task"
          >
            <Pencil size={12} />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(task.id); }}
            className="w-6 h-6 rounded flex items-center justify-center text-[var(--txt-m)] hover:text-[var(--danger)] hover:bg-[#1c0505] transition-colors"
            aria-label="Delete task"
          >
            <Trash2 size={12} />
          </button>
        </div>
      </div>

      <div className="px-3 pb-3 pl-8 space-y-2.5 mt-1.5">
        {/* Project name */}
        <p className="text-xs text-[var(--accent)] font-medium truncate">{task.projectName}</p>

        {/* Tags */}
        {task.tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {task.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="px-1.5 py-0.5 text-[10px] rounded-full bg-[var(--surface-el)] text-[var(--txt-2)] border border-[var(--border)]"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Footer row */}
        <div className="flex items-center justify-between gap-2">
          <PriorityBadge priority={task.priority} size="sm" />

          <div className="flex items-center gap-2">
            {/* Due date */}
            {task.dueDate && (
              <span
                className={cn(
                  'flex items-center gap-1 text-[10px] font-medium',
                  isOverdue ? 'text-[var(--danger)]' : 'text-[var(--txt-m)]'
                )}
              >
                {isOverdue ? <AlertCircle size={10} /> : <Calendar size={10} />}
                {formatDate(task.dueDate)}
              </span>
            )}

            {/* Assignee avatar */}
            <Avatar name={task.assignee.name} size="xs" />
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── Overlay variant (non-sortable clone used in DragOverlay) ─────────────────

export const KanbanCardOverlay: React.FC<{ task: Task }> = ({ task }) => (
  <KanbanCard
    task={task}
    onEdit={() => undefined}
    onDelete={() => undefined}
    onClick={() => undefined}
    isOverlay
  />
);
