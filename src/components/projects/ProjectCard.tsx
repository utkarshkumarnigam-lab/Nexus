import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, MoreVertical, Edit3, Trash2, ExternalLink } from 'lucide-react';
import { AvatarGroup } from '@/components/ui/Avatar';
import { ProjectStatusBadge, PriorityBadge } from '@/components/ui/Badge';
import { Dropdown } from '@/components/ui/Dropdown';
import { formatDate, getDaysUntil, cn } from '@/utils';
import type { Project } from '@/types';

interface ProjectCardProps {
  project: Project;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
}

export const ProjectCard: React.FC<ProjectCardProps> = ({ project, onEdit, onDelete }) => {
  const navigate = useNavigate();
  const daysUntil = getDaysUntil(project.dueDate);
  const isOverdue = daysUntil < 0 && project.status !== 'completed';
  const isDueSoon = daysUntil >= 0 && daysUntil <= 7 && project.status !== 'completed';

  const menuItems = [
    {
      id: 'view',
      label: 'View Details',
      icon: <ExternalLink size={13} />,
      onClick: () => navigate(`/projects/${project.id}`),
    },
    {
      id: 'edit',
      label: 'Edit Project',
      icon: <Edit3 size={13} />,
      onClick: () => onEdit(project.id),
    },
    {
      id: 'delete',
      label: 'Delete Project',
      icon: <Trash2 size={13} />,
      danger: true,
      onClick: () => onDelete(project.id),
      divider: true,
    },
  ];

  return (
    <div
      className="card hover:border-[var(--accent)]/30 transition-all duration-200 flex flex-col overflow-hidden group"
      role="article"
    >
      {/* Color header strip */}
      <div className="h-1.5 w-full" style={{ backgroundColor: project.color }} />

      <div className="p-5 flex flex-col flex-1">
        {/* Header row */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
              style={{ backgroundColor: `${project.color}22` }}
            >
              <span className="text-sm font-bold" style={{ color: project.color }}>
                {project.name.charAt(0)}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <button
                onClick={() => navigate(`/projects/${project.id}`)}
                className="text-sm font-semibold text-[var(--txt)] hover:text-[var(--accent)] transition-colors text-left truncate block w-full"
              >
                {project.name}
              </button>
              <p className="text-xs text-[var(--txt-m)] mt-0.5 line-clamp-2 leading-relaxed">
                {project.description}
              </p>
            </div>
          </div>
          <Dropdown
            trigger={
              <button className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--txt-m)] hover:text-[var(--txt)] hover:bg-[var(--surface-el)] transition-colors opacity-0 group-hover:opacity-100">
                <MoreVertical size={14} />
              </button>
            }
            items={menuItems}
            align="right"
          />
        </div>

        {/* Status + Priority */}
        <div className="flex items-center gap-2 mb-4">
          <ProjectStatusBadge status={project.status} size="sm" />
          <PriorityBadge priority={project.priority} size="sm" />
        </div>

        {/* Progress */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs text-[var(--txt-m)]">Progress</span>
            <span className="text-xs font-semibold text-[var(--txt)]">{project.progress}%</span>
          </div>
          <div className="h-1.5 bg-[var(--surface-el)] rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${project.progress}%`, backgroundColor: project.color }}
            />
          </div>
          <div className="flex items-center justify-between mt-1">
            <span className="text-[10px] text-[var(--txt-m)]">
              {project.tasksCompleted}/{project.tasksTotal} tasks
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between mt-auto pt-3 border-t border-[var(--border-sub)]">
          <AvatarGroup
            users={project.members.map((m) => ({ name: m.name, id: m.id }))}
            max={4}
            size="xs"
          />
          <div className={cn(
            'flex items-center gap-1 text-[10px] font-medium',
            isOverdue && 'text-[var(--danger)]',
            isDueSoon && !isOverdue && 'text-[var(--warning)]',
            !isOverdue && !isDueSoon && 'text-[var(--txt-m)]'
          )}>
            <Calendar size={10} />
            {isOverdue
              ? `${Math.abs(daysUntil)}d overdue`
              : project.status === 'completed'
              ? formatDate(project.dueDate)
              : daysUntil === 0 ? 'Due today'
              : `${daysUntil}d left`}
          </div>
        </div>
      </div>
    </div>
  );
};
