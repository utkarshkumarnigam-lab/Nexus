import React, { useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Mail,
  Calendar,
  CheckCircle2,
  Clock,
  AlertCircle,
  Briefcase,
  BarChart2,
} from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { PriorityBadge, TaskStatusBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useTeamStore, useDashboardStore } from '@/stores';
import { formatDate, clampPercent } from '@/utils';

export const MemberProfilePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { members } = useTeamStore();
  const { tasks, projects } = useDashboardStore();

  const member = members.find((m) => m.id === id);

  const memberTasks = useMemo(() => tasks.filter((t) => t.assignee.id === id), [tasks, id]);
  const memberProjects = useMemo(() => {
    const pIds = new Set(memberTasks.map((t) => t.projectId));
    return projects.filter((p) => pIds.has(p.id));
  }, [projects, memberTasks]);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const stats = useMemo(() => {
    const total = memberTasks.length;
    const completed = memberTasks.filter((t) => t.status === 'done').length;
    const inProgress = memberTasks.filter((t) => t.status === 'in_progress').length;
    const review = memberTasks.filter((t) => t.status === 'review').length;
    const todo = memberTasks.filter((t) => t.status === 'todo').length;
    const overdue = memberTasks.filter((t) => {
      if (t.status === 'done') return false;
      const d = new Date(t.dueDate);
      d.setHours(0, 0, 0, 0);
      return d < today;
    }).length;
    const pct = total === 0 ? 0 : Math.round((completed / total) * 100);
    return { total, completed, inProgress, review, todo, overdue, pct };
  }, [memberTasks, today]);

  if (!member) {
    return (
      <div className="flex items-center justify-center min-h-[400px] p-6">
        <div className="text-center">
          <p className="text-sm text-[var(--txt-2)] mb-4">Member not found.</p>
          <Button variant="secondary" size="sm" onClick={() => navigate('/team')}>Back to Team</Button>
        </div>
      </div>
    );
  }

  const workloadLabel =
    stats.total === 0 ? 'No tasks' :
    stats.total <= 2 ? 'Light' :
    stats.total <= 4 ? 'Balanced' : 'High';

  const workloadColor =
    stats.total === 0 ? 'var(--txt-m)' :
    stats.total <= 2 ? 'var(--success)' :
    stats.total <= 4 ? 'var(--accent)' : 'var(--danger)';

  return (
    <div className="p-6 lg:p-8 max-w-[1200px] mx-auto animate-fade-in">
      {/* Back */}
      <button
        onClick={() => navigate('/team')}
        className="flex items-center gap-2 text-xs text-[var(--txt-m)] hover:text-[var(--txt)] mb-6 transition-colors group"
      >
        <ArrowLeft size={14} className="group-hover:-translate-x-0.5 transition-transform" />
        Back to Team
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ── Left: Profile card ── */}
        <div className="lg:col-span-1 space-y-4">
          <div className="card p-6 text-center">
            <div className="flex justify-center mb-4">
              <Avatar name={member.name} size="xl" />
            </div>
            <h1 className="text-lg font-bold text-[var(--txt)] mb-1">{member.name}</h1>
            <p className="text-sm text-[var(--txt-2)] mb-3">{member.role}</p>
            <Badge variant={member.status === 'active' ? 'success' : 'default'} dot>
              {member.status === 'active' ? 'Active' : 'Inactive'}
            </Badge>

            <div className="mt-5 space-y-3 text-left">
              <div className="flex items-center gap-2 text-xs text-[var(--txt-2)]">
                <Mail size={13} className="text-[var(--txt-m)]" />
                <span className="truncate">{member.email}</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-[var(--txt-2)]">
                <Briefcase size={13} className="text-[var(--txt-m)]" />
                <span>{member.department}</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-[var(--txt-2)]">
                <Calendar size={13} className="text-[var(--txt-m)]" />
                <span>Joined {formatDate(member.joinedAt)}</span>
              </div>
            </div>
          </div>

          {/* Workload card */}
          <div className="card p-5">
            <h3 className="text-xs font-semibold text-[var(--txt-2)] uppercase tracking-wider mb-4">Workload</h3>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-[var(--txt-m)]">Level</span>
              <span className="text-xs font-semibold" style={{ color: workloadColor }}>{workloadLabel}</span>
            </div>
            <div className="h-2 bg-[var(--surface-el)] rounded-full overflow-hidden mb-4">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${clampPercent(Math.min(100, stats.total * 20))}%`,
                  backgroundColor: workloadColor,
                }}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Total Tasks', val: stats.total, color: 'var(--txt)' },
                { label: 'Completed', val: stats.completed, color: 'var(--success)' },
                { label: 'In Progress', val: stats.inProgress, color: 'var(--accent)' },
                { label: 'Overdue', val: stats.overdue, color: 'var(--danger)' },
              ].map(({ label, val, color }) => (
                <div key={label} className="bg-[var(--surface-el)] rounded-xl p-3 text-center">
                  <p className="text-base font-bold" style={{ color }}>{val}</p>
                  <p className="text-[10px] text-[var(--txt-m)]">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Right: Stats + tasks + projects ── */}
        <div className="lg:col-span-2 space-y-5">
          {/* Performance overview */}
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-4">
              <BarChart2 size={16} className="text-[var(--accent)]" />
              <h2 className="text-sm font-semibold text-[var(--txt)]">Performance Overview</h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
              {[
                { icon: CheckCircle2, label: 'Completed', val: stats.completed, color: 'text-[var(--success)]' },
                { icon: Clock, label: 'In Progress', val: stats.inProgress + stats.review, color: 'text-[var(--accent)]' },
                { icon: AlertCircle, label: 'Overdue', val: stats.overdue, color: 'text-[var(--danger)]' },
                { icon: Briefcase, label: 'Projects', val: memberProjects.length, color: 'text-[var(--warning)]' },
              ].map(({ icon: Icon, label, val, color }) => (
                <div key={label} className="bg-[var(--surface-el)] rounded-xl p-4 text-center">
                  <span className={color}><Icon size={18} className="mx-auto mb-1" /></span>
                  <p className="text-xl font-bold text-[var(--txt)]">{val}</p>
                  <p className="text-[10px] text-[var(--txt-m)]">{label}</p>
                </div>
              ))}
            </div>

            {/* Completion bar */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs text-[var(--txt-m)]">Overall Completion</span>
                <span className="text-xs font-bold text-[var(--txt)]">{stats.pct}%</span>
              </div>
              <div className="h-2.5 bg-[var(--surface-el)] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[var(--accent)] rounded-full transition-all duration-700"
                  style={{ width: `${stats.pct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Assigned Tasks */}
          <div className="card p-5">
            <h2 className="text-sm font-semibold text-[var(--txt)] mb-4">
              Assigned Tasks <span className="text-[var(--txt-m)] font-normal ml-1">({memberTasks.length})</span>
            </h2>
            {memberTasks.length === 0 ? (
              <p className="text-sm text-[var(--txt-m)] py-6 text-center">No tasks assigned</p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {memberTasks.map((t) => {
                  const due = new Date(t.dueDate);
                  due.setHours(0, 0, 0, 0);
                  const isOverdue = t.status !== 'done' && due < today;
                  return (
                    <div key={t.id} className="flex items-center gap-3 py-2.5 px-3 rounded-lg bg-[var(--surface-el)] hover:bg-[var(--border)] transition-colors">
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-[var(--txt)] truncate">{t.title}</p>
                        <p className="text-[10px] text-[var(--accent)] truncate">{t.projectName}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <PriorityBadge priority={t.priority} size="sm" />
                        <TaskStatusBadge status={t.status} size="sm" />
                        {isOverdue && (
                          <span className="text-[10px] text-[var(--danger)] flex items-center gap-0.5 font-medium">
                            <AlertCircle size={10} /> Overdue
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Projects */}
          <div className="card p-5">
            <h2 className="text-sm font-semibold text-[var(--txt)] mb-4">
              Projects <span className="text-[var(--txt-m)] font-normal ml-1">({memberProjects.length})</span>
            </h2>
            {memberProjects.length === 0 ? (
              <p className="text-sm text-[var(--txt-m)] py-6 text-center">No projects assigned</p>
            ) : (
              <div className="space-y-3">
                {memberProjects.map((p) => (
                  <div key={p.id} className="flex items-center gap-3 py-2.5 px-3 rounded-lg bg-[var(--surface-el)]">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: p.color }} />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-[var(--txt)] truncate">{p.name}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="w-20 h-1.5 bg-[var(--border)] rounded-full overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${p.progress}%`, backgroundColor: p.color }} />
                      </div>
                      <span className="text-[10px] font-semibold text-[var(--txt)]">{p.progress}%</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
