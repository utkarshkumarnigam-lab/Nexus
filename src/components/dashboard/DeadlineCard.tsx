import React from 'react';
import { Calendar, AlertCircle } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { PriorityBadge } from '@/components/ui/Badge';
import { getDaysUntil, cn } from '@/utils';
import type { Task } from '@/types';

interface DeadlineCardProps {
  task: Task;
  className?: string;
}

export const DeadlineCard: React.FC<DeadlineCardProps> = ({ task, className }) => {
  const daysUntil = getDaysUntil(task.dueDate);
  const isOverdue = daysUntil < 0;
  const isDueSoon = daysUntil >= 0 && daysUntil <= 2;

  return (
    <div
      className={cn(
        'flex items-start gap-3 p-3 rounded-xl transition-colors hover:bg-[var(--surface-el)] group',
        className
      )}
    >
      {/* Priority color strip */}
      <div
        className={cn(
          'w-1 self-stretch rounded-full shrink-0 mt-0.5',
          task.priority === 'critical' && 'bg-[var(--danger)]',
          task.priority === 'high' && 'bg-[#f97316]',
          task.priority === 'medium' && 'bg-[var(--warning)]',
          task.priority === 'low' && 'bg-[var(--txt-m)]'
        )}
      />
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2 mb-1">
          <p className="text-sm font-medium text-[var(--txt)] leading-snug truncate">
            {task.title}
          </p>
          <PriorityBadge priority={task.priority} size="sm" />
        </div>
        <p className="text-xs text-[var(--accent)] font-medium mb-2 truncate">
          {task.projectName}
        </p>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1.5">
            <Avatar name={task.assignee.name} size="xs" />
            <span className="text-xs text-[var(--txt-2)]">{task.assignee.name}</span>
          </div>
          <div
            className={cn(
              'flex items-center gap-1 text-xs font-medium',
              isOverdue && 'text-[var(--danger)]',
              isDueSoon && !isOverdue && 'text-[var(--warning)]',
              !isOverdue && !isDueSoon && 'text-[var(--txt-m)]'
            )}
          >
            {isOverdue ? (
              <AlertCircle size={11} />
            ) : (
              <Calendar size={11} />
            )}
            {isOverdue
              ? `${Math.abs(daysUntil)}d overdue`
              : daysUntil === 0
              ? 'Due today'
              : daysUntil === 1
              ? 'Due tomorrow'
              : `${daysUntil}d left`}
          </div>
        </div>
      </div>
    </div>
  );
};

interface UpcomingDeadlinesProps {
  tasks: Task[];
  className?: string;
}

export const UpcomingDeadlines: React.FC<UpcomingDeadlinesProps> = ({
  tasks,
  className,
}) => {
  const sorted = [...tasks].sort(
    (a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
  );

  if (sorted.length === 0) {
    return (
      <div className={cn('card p-6', className)}>
        <h2 className="text-base font-semibold text-[var(--txt)] mb-4">Upcoming Deadlines</h2>
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <div className="w-12 h-12 rounded-full bg-[var(--surface-el)] flex items-center justify-center mb-3">
            <Calendar size={20} className="text-[var(--txt-m)]" />
          </div>
          <p className="text-sm text-[var(--txt-2)]">No deadlines match your search</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('card p-6', className)}>
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-base font-semibold text-[var(--txt)]">Upcoming Deadlines</h2>
        <span className="text-xs text-[var(--txt-m)]">{sorted.length} tasks</span>
      </div>
      <div className="space-y-1">
        {sorted.map((task) => (
          <DeadlineCard key={task.id} task={task} />
        ))}
      </div>
    </div>
  );
};
