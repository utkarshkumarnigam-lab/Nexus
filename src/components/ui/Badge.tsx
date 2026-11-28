import React from 'react';
import { cn } from '@/utils';
import type { Priority, TaskStatus, ProjectStatus } from '@/types';

type BadgeVariant =
  | 'default'
  | 'accent'
  | 'success'
  | 'warning'
  | 'danger'
  | 'outline';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
  className?: string;
  dot?: boolean;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default: 'bg-[var(--surface-el)] text-[var(--txt-2)] border border-[var(--border)]',
  accent: 'bg-[var(--accent-s)] text-[var(--accent)] border border-[var(--accent)]/20',
  success: 'bg-[#052e16] text-[var(--success)] border border-[var(--success)]/20',
  warning: 'bg-[#1c1407] text-[var(--warning)] border border-[var(--warning)]/20',
  danger: 'bg-[#1c0505] text-[var(--danger)] border border-[var(--danger)]/20',
  outline: 'bg-transparent text-[var(--txt-2)] border border-[var(--border)]',
};

const SIZE_CLASSES = {
  sm: 'px-1.5 py-0.5 text-[10px] font-medium',
  md: 'px-2 py-0.5 text-xs font-medium',
};

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'default',
  size = 'md',
  className,
  dot = false,
}) => {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className
      )}
    >
      {dot && (
        <span
          className={cn(
            'w-1.5 h-1.5 rounded-full',
            variant === 'success' && 'bg-[var(--success)]',
            variant === 'warning' && 'bg-[var(--warning)]',
            variant === 'danger' && 'bg-[var(--danger)]',
            variant === 'accent' && 'bg-[var(--accent)]',
            (variant === 'default' || variant === 'outline') && 'bg-[var(--txt-m)]'
          )}
        />
      )}
      {children}
    </span>
  );
};

// ─── Priority Badge ───────────────────────────────────────────────────────────

const PRIORITY_CONFIG: Record<Priority, { label: string; variant: BadgeVariant }> = {
  low: { label: 'Low', variant: 'default' },
  medium: { label: 'Medium', variant: 'warning' },
  high: { label: 'High', variant: 'danger' },
  critical: { label: 'Critical', variant: 'danger' },
};

export const PriorityBadge: React.FC<{ priority: Priority; size?: BadgeProps['size'] }> = ({
  priority,
  size,
}) => {
  const config = PRIORITY_CONFIG[priority];
  return (
    <Badge variant={config.variant} size={size} dot>
      {config.label}
    </Badge>
  );
};

// ─── Status Badge ─────────────────────────────────────────────────────────────

const TASK_STATUS_CONFIG: Record<TaskStatus, { label: string; variant: BadgeVariant }> = {
  todo: { label: 'To Do', variant: 'default' },
  in_progress: { label: 'In Progress', variant: 'accent' },
  review: { label: 'Review', variant: 'warning' },
  done: { label: 'Done', variant: 'success' },
};

export const TaskStatusBadge: React.FC<{ status: TaskStatus; size?: BadgeProps['size'] }> = ({
  status,
  size,
}) => {
  const config = TASK_STATUS_CONFIG[status];
  return (
    <Badge variant={config.variant} size={size} dot>
      {config.label}
    </Badge>
  );
};

const PROJECT_STATUS_CONFIG: Record<ProjectStatus, { label: string; variant: BadgeVariant }> = {
  planning: { label: 'Planning', variant: 'warning' },
  active: { label: 'Active', variant: 'success' },
  paused: { label: 'Paused', variant: 'default' },
  completed: { label: 'Completed', variant: 'accent' },
};

export const ProjectStatusBadge: React.FC<{
  status: ProjectStatus;
  size?: BadgeProps['size'];
}> = ({ status, size }) => {
  const config = PROJECT_STATUS_CONFIG[status];
  return (
    <Badge variant={config.variant} size={size} dot>
      {config.label}
    </Badge>
  );
};
