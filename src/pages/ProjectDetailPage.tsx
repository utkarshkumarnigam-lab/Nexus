import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft, Edit3, Trash2, Plus, Calendar, Users,
  CheckSquare, Clock, TrendingUp, AlertCircle,
} from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { ProjectStatusBadge, PriorityBadge, TaskStatusBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ProjectForm } from '@/components/projects/ProjectForm';
import { TaskForm } from '@/components/tasks/TaskForm';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useDashboardStore, useModalStore, useToastStore } from '@/stores';
import { formatDate, getDaysUntil, cn } from '@/utils';

export const ProjectDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { projects, tasks, deleteProject } = useDashboardStore();
  const { showToast } = useToastStore();
  const { editProjectId, openEditProject, closeAllModals } = useModalStore();

  const [taskFormOpen, setTaskFormOpen] = useState(false);
  const [editTaskId, setEditTaskId] = useState<string | null>(null);
  const [showDeleteProject, setShowDeleteProject] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const project = projects.find((p) => p.id === id);
  const projectTasks = tasks.filter((t) => t.projectId === id);

  if (!project) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] animate-fade-in">
        <AlertCircle size={40} className="text-[var(--txt-m)] mb-4" />
        <h2 className="text-lg font-semibold text-[var(--txt)] mb-2">Project not found</h2>
        <p className="text-sm text-[var(--txt-m)] mb-4">This project may have been deleted.</p>
        <Button variant="secondary" leftIcon={<ArrowLeft size={14} />} onClick={() => navigate('/projects')}>
          Back to Projects
        </Button>
      </div>
    );
  }

  const daysUntil = getDaysUntil(project.dueDate);
  const isOverdue = daysUntil < 0 && project.status !== 'completed';
  const completedCount = projectTasks.filter((t) => t.status === 'done').length;
  const inProgressCount = projectTasks.filter((t) => t.status === 'in_progress').length;

  const handleDeleteProject = async () => {
    setDeleting(true);
    await new Promise((r) => setTimeout(r, 400));
    deleteProject(project.id);
    showToast(`Project "${project.name}" deleted`, 'success');
    navigate('/projects');
  };

  const isProjectFormOpen = editProjectId === id;

  return (
    <div className="p-6 lg:p-8 max-w-[1200px] mx-auto animate-fade-in">
      {/* ── Breadcrumb + Back ── */}
      <div className="flex items-center gap-2 text-xs text-[var(--txt-m)] mb-6">
        <Link to="/projects" className="hover:text-[var(--txt)] transition-colors flex items-center gap-1">
          <ArrowLeft size={12} /> Projects
        </Link>
        <span>/</span>
        <span className="text-[var(--txt)]">{project.name}</span>
      </div>

      {/* ── Project Header ── */}
      <div className="card p-6 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-start gap-4 justify-between">
          <div className="flex items-start gap-4">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 text-white text-lg font-bold"
              style={{ backgroundColor: project.color }}
            >
              {project.name.charAt(0)}
            </div>
            <div>
              <h1 className="text-xl font-bold text-[var(--txt)] mb-1">{project.name}</h1>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <ProjectStatusBadge status={project.status} />
                <PriorityBadge priority={project.priority} />
              </div>
              <p className="text-sm text-[var(--txt-2)] leading-relaxed max-w-xl">{project.description}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button variant="secondary" size="sm" leftIcon={<Edit3 size={13} />} onClick={() => openEditProject(project.id)}>
              Edit
            </Button>
            <Button variant="ghost" size="sm" leftIcon={<Trash2 size={13} />} className="text-[var(--danger)] hover:bg-[#1c0505]" onClick={() => setShowDeleteProject(true)}>
              Delete
            </Button>
          </div>
        </div>
      </div>

      {/* ── Overview Stats ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          {
            label: 'Progress',
            value: `${project.progress}%`,
            icon: TrendingUp,
            color: 'text-[var(--accent)]',
            bg: 'bg-[var(--accent-s)]',
            sub: (
              <div className="mt-2 h-1.5 bg-[var(--surface-el)] rounded-full overflow-hidden">
                <div className="h-full rounded-full" style={{ width: `${project.progress}%`, backgroundColor: project.color }} />
              </div>
            ),
          },
          {
            label: 'Tasks',
            value: `${completedCount}/${projectTasks.length}`,
            icon: CheckSquare,
            color: 'text-[var(--success)]',
            bg: 'bg-[#052e16]',
            sub: <p className="text-[10px] text-[var(--txt-m)] mt-1">{inProgressCount} in progress</p>,
          },
          {
            label: 'Team',
            value: String(project.members.length),
            icon: Users,
            color: 'text-[var(--warning)]',
            bg: 'bg-[#1c1407]',
            sub: <p className="text-[10px] text-[var(--txt-m)] mt-1">members</p>,
          },
          {
            label: isOverdue ? 'Overdue by' : 'Days left',
            value: `${Math.abs(daysUntil)}d`,
            icon: Clock,
            color: isOverdue ? 'text-[var(--danger)]' : daysUntil <= 7 ? 'text-[var(--warning)]' : 'text-[var(--txt-2)]',
            bg: isOverdue ? 'bg-[#1c0505]' : 'bg-[var(--surface-el)]',
            sub: <p className="text-[10px] text-[var(--txt-m)] mt-1">{isOverdue ? formatDate(project.dueDate) : `Due ${formatDate(project.dueDate)}`}</p>,
          },
        ].map((stat) => (
          <div key={stat.label} className="card p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-[var(--txt-m)] font-medium">{stat.label}</span>
              <div className={cn('w-7 h-7 rounded-lg flex items-center justify-center', stat.bg, stat.color)}>
                <stat.icon size={14} />
              </div>
            </div>
            <p className={cn('text-2xl font-bold', stat.color)}>{stat.value}</p>
            {stat.sub}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ── Left Column: Details + Team ── */}
        <div className="space-y-6">
          {/* Dates */}
          <div className="card p-5">
            <h2 className="text-sm font-semibold text-[var(--txt)] mb-4">Timeline</h2>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs text-[var(--txt-m)]">
                  <Calendar size={13} /> Start Date
                </div>
                <span className="text-xs font-medium text-[var(--txt)]">{formatDate(project.startDate)}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs text-[var(--txt-m)]">
                  <Calendar size={13} /> Due Date
                </div>
                <span className={cn('text-xs font-medium', isOverdue ? 'text-[var(--danger)]' : 'text-[var(--txt)]')}>
                  {formatDate(project.dueDate)}
                </span>
              </div>
            </div>
          </div>

          {/* Team members */}
          <div className="card p-5">
            <h2 className="text-sm font-semibold text-[var(--txt)] mb-4 flex items-center gap-2">
              <Users size={14} className="text-[var(--txt-m)]" />
              Team · {project.members.length}
            </h2>
            {project.members.length === 0 ? (
              <p className="text-xs text-[var(--txt-m)]">No members assigned</p>
            ) : (
              <div className="space-y-3">
                {project.members.map((member) => (
                  <div key={member.id} className="flex items-center gap-3">
                    <Avatar name={member.name} size="sm" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-[var(--txt)] truncate">{member.name}</p>
                      <p className="text-[10px] text-[var(--txt-m)]">{member.role}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── Right Column: Tasks ── */}
        <div className="lg:col-span-2">
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between p-5 border-b border-[var(--border)]">
              <h2 className="text-sm font-semibold text-[var(--txt)] flex items-center gap-2">
                <CheckSquare size={14} className="text-[var(--txt-m)]" />
                Tasks · {projectTasks.length}
              </h2>
              <Button
                variant="outline"
                size="xs"
                leftIcon={<Plus size={12} />}
                onClick={() => { setTaskFormOpen(true); setEditTaskId(null); }}
              >
                Add Task
              </Button>
            </div>

            {projectTasks.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center px-6">
                <CheckSquare size={28} className="text-[var(--txt-m)] mb-3" />
                <p className="text-sm text-[var(--txt-2)] mb-3">No tasks yet for this project</p>
                <Button variant="primary" size="sm" leftIcon={<Plus size={13} />} onClick={() => { setTaskFormOpen(true); setEditTaskId(null); }}>
                  Add First Task
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[500px]">
                  <thead>
                    <tr className="border-b border-[var(--border)] bg-[var(--surface-el)]">
                      <th className="px-4 py-2.5 text-left text-[10px] font-medium text-[var(--txt-m)] uppercase tracking-wider">Task</th>
                      <th className="px-4 py-2.5 text-left text-[10px] font-medium text-[var(--txt-m)] uppercase tracking-wider hidden sm:table-cell">Assignee</th>
                      <th className="px-4 py-2.5 text-left text-[10px] font-medium text-[var(--txt-m)] uppercase tracking-wider">Priority</th>
                      <th className="px-4 py-2.5 text-left text-[10px] font-medium text-[var(--txt-m)] uppercase tracking-wider">Status</th>
                      <th className="px-4 py-2.5 text-left text-[10px] font-medium text-[var(--txt-m)] uppercase tracking-wider hidden sm:table-cell">Due</th>
                      <th className="px-4 py-2.5 w-16"><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {projectTasks.map((task) => {
                      const due = task.dueDate ? getDaysUntil(task.dueDate) : null;
                      const over = due !== null && due < 0 && task.status !== 'done';
                      return (
                        <tr key={task.id} className="border-b border-[var(--border)] hover:bg-[var(--surface-el)] transition-colors group last:border-b-0">
                          <td className="px-4 py-3">
                            <p className="text-xs font-medium text-[var(--txt)] truncate max-w-[200px]">{task.title}</p>
                          </td>
                          <td className="px-4 py-3 hidden sm:table-cell">
                            <div className="flex items-center gap-1.5">
                              <Avatar name={task.assignee.name} size="xs" />
                              <span className="text-xs text-[var(--txt-2)] truncate max-w-[80px]">{task.assignee.name.split(' ')[0]}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3"><PriorityBadge priority={task.priority} size="sm" /></td>
                          <td className="px-4 py-3"><TaskStatusBadge status={task.status} size="sm" /></td>
                          <td className="px-4 py-3 hidden sm:table-cell">
                            <span className={cn('text-xs', over ? 'text-[var(--danger)]' : 'text-[var(--txt-m)]')}>
                              {task.dueDate ? formatDate(task.dueDate) : '—'}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button onClick={() => { setEditTaskId(task.id); setTaskFormOpen(true); }} className="w-6 h-6 rounded flex items-center justify-center text-[var(--txt-m)] hover:text-[var(--accent)] transition-colors" aria-label="Edit">
                                <Edit3 size={12} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Modals ── */}
      {isProjectFormOpen && (
        <ProjectForm projectId={id ?? null} onClose={closeAllModals} />
      )}

      {taskFormOpen && (
        <TaskForm
          taskId={editTaskId}
          preProjectId={id}
          onClose={() => { setTaskFormOpen(false); setEditTaskId(null); }}
        />
      )}

      <ConfirmDialog
        isOpen={showDeleteProject}
        title="Delete Project"
        description={`Delete "${project.name}"? All ${projectTasks.length} related tasks will also be removed. This cannot be undone.`}
        confirmLabel="Delete Project"
        variant="danger"
        loading={deleting}
        onConfirm={handleDeleteProject}
        onCancel={() => setShowDeleteProject(false)}
      />
    </div>
  );
};
