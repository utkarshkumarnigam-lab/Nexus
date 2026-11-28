import React from 'react';
import {
  CheckCircle2,
  MessageSquare,
  Plus,
  UserPlus,
  Edit3,
  FileText,
  FolderPlus,
  Clock,
} from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { formatRelativeTime } from '@/utils';
import type { ActivityItem, ActivityType } from '@/types';
import { cn } from '@/utils';

const ACTIVITY_CONFIG: Record<
  ActivityType,
  { icon: React.FC<{ size?: number; className?: string }>; color: string }
> = {
  task_completed: { icon: CheckCircle2, color: 'text-[var(--success)]' },
  comment_added: { icon: MessageSquare, color: 'text-[var(--accent)]' },
  task_created: { icon: Plus, color: 'text-[var(--accent-h)]' },
  member_joined: { icon: UserPlus, color: 'text-[var(--success)]' },
  task_updated: { icon: Edit3, color: 'text-[var(--warning)]' },
  file_uploaded: { icon: FileText, color: 'text-[var(--txt-2)]' },
  project_created: { icon: FolderPlus, color: 'text-[var(--accent)]' },
  deadline_updated: { icon: Clock, color: 'text-[var(--warning)]' },
};

interface ActivityFeedProps {
  activities: ActivityItem[];
  className?: string;
}

export const ActivityFeed: React.FC<ActivityFeedProps> = ({ activities, className }) => {
  if (activities.length === 0) {
    return (
      <div className={cn('card p-6', className)}>
        <h2 className="text-base font-semibold text-[var(--txt)] mb-4">Recent Activity</h2>
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <div className="w-12 h-12 rounded-full bg-[var(--surface-el)] flex items-center justify-center mb-3">
            <Clock size={20} className="text-[var(--txt-m)]" />
          </div>
          <p className="text-sm text-[var(--txt-2)]">No activity matches your search</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('card p-6', className)}>
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-base font-semibold text-[var(--txt)]">Recent Activity</h2>
        <span className="text-xs text-[var(--txt-m)]">{activities.length} events</span>
      </div>
      <div className="space-y-1">
        {activities.map((activity, idx) => {
          const config = ACTIVITY_CONFIG[activity.type];
          const Icon = config.icon;
          return (
            <div
              key={activity.id}
              className={cn(
                'flex items-start gap-3 p-3 rounded-xl transition-colors hover:bg-[var(--surface-el)] group',
                idx < activities.length - 1 && 'relative'
              )}
            >
              <div className="relative shrink-0">
                <Avatar name={activity.user.name} size="sm" />
                <div
                  className={cn(
                    'absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full',
                    'bg-[var(--surface)] border border-[var(--border)]',
                    'flex items-center justify-center',
                    config.color
                  )}
                >
                  <Icon size={9} />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-[var(--txt)] leading-snug">
                  <span className="font-medium">{activity.user.name}</span>{' '}
                  <span className="text-[var(--txt-2)]">{activity.description}</span>
                </p>
                <p className="text-xs text-[var(--txt-m)] mt-0.5">
                  {formatRelativeTime(activity.timestamp)}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
