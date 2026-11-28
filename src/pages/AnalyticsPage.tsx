import React, { useState, useMemo } from 'react';
import {
  AreaChart, Area,
  BarChart, Bar,
  PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { BarChart3, TrendingUp, Users, Layers, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useDashboardStore, useDashboardStats, useTeamStore } from '@/stores';
import { CHART_DATA_7D, CHART_DATA_14D, CHART_DATA_30D, CHART_DATA_90D } from '@/data';
import { cn, clampPercent } from '@/utils';
import type { DateRange } from '@/types';

// ─── Shared tooltip ───────────────────────────────────────────────────────────

interface TooltipProps {
  active?: boolean;
  payload?: Array<{ value: number; name: string; color: string }>;
  label?: string;
}

function ChartTooltip({ active, payload, label }: TooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[var(--surface-el)] border border-[var(--border)] rounded-xl p-3 shadow-lg text-xs">
      {label && <p className="text-[var(--txt-m)] mb-2 font-medium">{label}</p>}
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2 mb-1">
          <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span className="text-[var(--txt-2)] capitalize">{p.name}:</span>
          <span className="text-[var(--txt)] font-semibold">{p.value}</span>
        </div>
      ))}
    </div>
  );
}

const DATE_RANGES: { value: DateRange; label: string }[] = [
  { value: '7d', label: '7d' },
  { value: '14d', label: '14d' },
  { value: '30d', label: '30d' },
  { value: '90d', label: '90d' },
];

const CHART_DATA_MAP: Record<DateRange, typeof CHART_DATA_7D> = {
  '7d': CHART_DATA_7D,
  '14d': CHART_DATA_14D,
  '30d': CHART_DATA_30D,
  '90d': CHART_DATA_90D,
};

const STATUS_COLORS = {
  todo: '#6b7280',
  in_progress: '#6366f1',
  review: '#8b5cf6',
  done: '#22c55e',
};

const PRIORITY_COLORS = {
  low: '#6b7280',
  medium: '#f59e0b',
  high: '#ef4444',
  critical: '#dc2626',
};

// ─── Stat box ─────────────────────────────────────────────────────────────────

interface KpiBoxProps {
  icon: React.FC<{ size?: number; className?: string }>;
  label: string;
  value: number | string;
  sub?: string;
  color?: string;
}

function KpiBox({ icon: Icon, label, value, sub, color = 'var(--accent)' }: KpiBoxProps) {
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between mb-3">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${color}18` }}>
          <span style={{ color }}><Icon size={17} /></span>
        </div>
      </div>
      <p className="text-2xl font-bold text-[var(--txt)]">{value}</p>
      <p className="text-xs text-[var(--txt-2)] mt-0.5">{label}</p>
      {sub && <p className="text-[10px] text-[var(--txt-m)] mt-1">{sub}</p>}
    </div>
  );
}

// ─── Main Analytics Page ──────────────────────────────────────────────────────

export const AnalyticsPage: React.FC = () => {
  const [dateRange, setDateRange] = useState<DateRange>('7d');
  const { tasks, projects } = useDashboardStore();
  const { totalProjects, activeTasks, completedTasks, overdueTasks } = useDashboardStats();
  const { members } = useTeamStore();

  const chartData = CHART_DATA_MAP[dateRange];
  const totalTasks = tasks.length;
  const completionRate = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  // Task status distribution
  const statusDist = useMemo(() => [
    { name: 'To Do', value: tasks.filter((t) => t.status === 'todo').length, color: STATUS_COLORS.todo },
    { name: 'In Progress', value: tasks.filter((t) => t.status === 'in_progress').length, color: STATUS_COLORS.in_progress },
    { name: 'Review', value: tasks.filter((t) => t.status === 'review').length, color: STATUS_COLORS.review },
    { name: 'Done', value: tasks.filter((t) => t.status === 'done').length, color: STATUS_COLORS.done },
  ].filter((d) => d.value > 0), [tasks]);

  // Priority distribution
  const priorityDist = useMemo(() => [
    { name: 'Low', value: tasks.filter((t) => t.priority === 'low').length, color: PRIORITY_COLORS.low },
    { name: 'Medium', value: tasks.filter((t) => t.priority === 'medium').length, color: PRIORITY_COLORS.medium },
    { name: 'High', value: tasks.filter((t) => t.priority === 'high').length, color: PRIORITY_COLORS.high },
    { name: 'Critical', value: tasks.filter((t) => t.priority === 'critical').length, color: PRIORITY_COLORS.critical },
  ].filter((d) => d.value > 0), [tasks]);

  // Project comparison
  const projectBar = useMemo(() =>
    projects.map((p) => ({
      name: p.name.length > 18 ? p.name.slice(0, 16) + '…' : p.name,
      progress: p.progress,
      total: p.tasksTotal,
      done: p.tasksCompleted,
      color: p.color,
    })),
  [projects]);

  // Team productivity
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const teamData = useMemo(() =>
    members.map((m) => {
      const mt = tasks.filter((t) => t.assignee.id === m.id);
      const done = mt.filter((t) => t.status === 'done').length;
      const overdue = mt.filter((t) => {
        if (t.status === 'done') return false;
        const d = new Date(t.dueDate);
        d.setHours(0, 0, 0, 0);
        return d < today;
      }).length;
      return {
        name: m.name.split(' ')[0],
        total: mt.length,
        completed: done,
        overdue,
        active: mt.length - done,
      };
    }).filter((d) => d.total > 0),
  [members, tasks, today]);

  const rangeTabClass = (val: DateRange) =>
    cn(
      'px-3 py-1.5 text-xs font-medium rounded-md transition-all duration-150',
      dateRange === val
        ? 'bg-[var(--accent)] text-white shadow-sm'
        : 'text-[var(--txt-2)] hover:text-[var(--txt)]'
    );

  const sectionHeader = (title: string, sub: string) => (
    <div className="mb-5">
      <h2 className="text-base font-semibold text-[var(--txt)]">{title}</h2>
      <p className="text-xs text-[var(--txt-m)] mt-0.5">{sub}</p>
    </div>
  );

  return (
    <div className="p-6 lg:p-8 max-w-[1400px] mx-auto animate-fade-in space-y-8">
      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[var(--accent-s)] flex items-center justify-center">
            <BarChart3 size={18} className="text-[var(--accent)]" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[var(--txt)]">Analytics</h1>
            <p className="text-xs text-[var(--txt-m)] mt-0.5">Derived from live project & task data</p>
          </div>
        </div>

        {/* Date range */}
        <div className="flex items-center gap-1 bg-[var(--surface-el)] rounded-lg p-1">
          {DATE_RANGES.map((r) => (
            <button key={r.value} onClick={() => setDateRange(r.value)} className={rangeTabClass(r.value)}>
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* ─── 1. Overall Performance KPIs ─── */}
      <section>
        {sectionHeader('Overall Performance', 'Real-time workspace statistics')}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <KpiBox icon={Layers} label="Total Projects" value={totalProjects} color="#6366f1" />
          <KpiBox icon={BarChart3} label="Total Tasks" value={totalTasks} color="#8b5cf6" />
          <KpiBox icon={CheckCircle2} label="Completed" value={completedTasks} color="#22c55e" />
          <KpiBox icon={TrendingUp} label="Active Tasks" value={activeTasks} color="#f59e0b" />
          <KpiBox icon={AlertTriangle} label="Overdue" value={overdueTasks} color="#ef4444" />
          <KpiBox icon={Users} label="Completion Rate" value={`${completionRate}%`} sub={`${completedTasks} of ${totalTasks}`} color="#06b6d4" />
        </div>
      </section>

      {/* ─── 2. Task Analytics ─── */}
      <section>
        {sectionHeader('Task Analytics', `Task velocity over the selected period`)}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Area chart: volume over time */}
          <div className="card p-5">
            <p className="text-xs font-semibold text-[var(--txt-2)] uppercase tracking-wider mb-4">Task Volume</p>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="gCompleted" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gPending" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: 'var(--txt-m)', fontSize: 10 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                <YAxis tick={{ fill: 'var(--txt-m)', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '12px' }} formatter={(v) => <span style={{ color: 'var(--txt-2)' }}>{v}</span>} />
                <Area type="monotone" dataKey="completed" name="Completed" stroke="#6366f1" strokeWidth={2} fill="url(#gCompleted)" dot={false} />
                <Area type="monotone" dataKey="created" name="Created" stroke="#8b5cf6" strokeWidth={2} fill="none" dot={false} strokeDasharray="4 2" />
                <Area type="monotone" dataKey="pending" name="Pending" stroke="#f59e0b" strokeWidth={2} fill="url(#gPending)" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Pie: status distribution */}
          <div className="card p-5">
            <p className="text-xs font-semibold text-[var(--txt-2)] uppercase tracking-wider mb-4">Status Distribution</p>
            {statusDist.length === 0 ? (
              <div className="flex items-center justify-center h-[220px] text-sm text-[var(--txt-m)]">No tasks</div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={statusDist}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={3}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                    labelLine={false}
                  >
                    {statusDist.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Bar: priority distribution */}
          <div className="card p-5">
            <p className="text-xs font-semibold text-[var(--txt-2)] uppercase tracking-wider mb-4">Priority Distribution</p>
            {priorityDist.length === 0 ? (
              <div className="flex items-center justify-center h-[200px] text-sm text-[var(--txt-m)]">No tasks</div>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={priorityDist} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: 'var(--txt-m)', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: 'var(--txt-m)', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar dataKey="value" name="Tasks" radius={[4, 4, 0, 0]}>
                    {priorityDist.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Completion rate ring */}
          <div className="card p-5 flex flex-col">
            <p className="text-xs font-semibold text-[var(--txt-2)] uppercase tracking-wider mb-4">Completion Rate</p>
            <div className="flex items-center justify-center flex-1">
              <div className="relative w-40 h-40">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="40" fill="none" stroke="var(--surface-el)" strokeWidth="10" />
                  <circle
                    cx="50" cy="50" r="40" fill="none"
                    stroke="var(--accent)" strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={`${clampPercent(completionRate) * 2.51327} 251.327`}
                    className="transition-all duration-700"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl font-bold text-[var(--txt)]">{completionRate}%</span>
                  <span className="text-xs text-[var(--txt-m)]">Complete</span>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 mt-4">
              <div className="bg-[var(--surface-el)] rounded-xl p-3 text-center">
                <p className="text-sm font-bold text-[var(--success)]">{completedTasks}</p>
                <p className="text-[10px] text-[var(--txt-m)]">Done</p>
              </div>
              <div className="bg-[var(--surface-el)] rounded-xl p-3 text-center">
                <p className="text-sm font-bold text-[var(--warning)]">{activeTasks}</p>
                <p className="text-[10px] text-[var(--txt-m)]">Pending</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 3. Project Analytics ─── */}
      <section>
        {sectionHeader('Project Analytics', 'Progress comparison across all projects')}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Progress bar chart */}
          <div className="card p-5">
            <p className="text-xs font-semibold text-[var(--txt-2)] uppercase tracking-wider mb-4">Project Progress</p>
            {projectBar.length === 0 ? (
              <p className="text-sm text-[var(--txt-m)] text-center py-10">No projects</p>
            ) : (
              <div className="space-y-4">
                {projectBar.map((p) => (
                  <div key={p.name}>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs text-[var(--txt-2)] truncate max-w-[200px]">{p.name}</span>
                      <span className="text-xs font-bold text-[var(--txt)]">{p.progress}%</span>
                    </div>
                    <div className="h-2 bg-[var(--surface-el)] rounded-full overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-700" style={{ width: `${p.progress}%`, backgroundColor: p.color }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Task counts per project bar chart */}
          <div className="card p-5">
            <p className="text-xs font-semibold text-[var(--txt-2)] uppercase tracking-wider mb-4">Tasks per Project</p>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={projectBar} margin={{ top: 5, right: 5, left: -20, bottom: 40 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: 'var(--txt-m)', fontSize: 10 }} axisLine={false} tickLine={false} angle={-25} textAnchor="end" />
                <YAxis tick={{ fill: 'var(--txt-m)', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} formatter={(v) => <span style={{ color: 'var(--txt-2)' }}>{v}</span>} />
                <Bar dataKey="done" name="Completed" fill="#22c55e" radius={[3, 3, 0, 0]} />
                <Bar dataKey="active" name="Active" fill="#6366f1" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Project status pie */}
          <div className="card p-5 lg:col-span-2">
            <p className="text-xs font-semibold text-[var(--txt-2)] uppercase tracking-wider mb-4">Project Health</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: 'Planning', count: projects.filter((p) => p.status === 'planning').length, color: '#f59e0b' },
                { label: 'Active', count: projects.filter((p) => p.status === 'active').length, color: '#22c55e' },
                { label: 'On Hold', count: projects.filter((p) => p.status === 'paused').length, color: '#6b7280' },
                { label: 'Completed', count: projects.filter((p) => p.status === 'completed').length, color: '#6366f1' },
              ].map(({ label, count, color }) => (
                <div key={label} className="card p-4 text-center border-l-4" style={{ borderLeftColor: color }}>
                  <p className="text-2xl font-bold text-[var(--txt)]">{count}</p>
                  <p className="text-xs text-[var(--txt-2)] mt-1">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─── 4. Team Analytics ─── */}
      <section>
        {sectionHeader('Team Analytics', 'Individual productivity and workload distribution')}
        {teamData.length === 0 ? (
          <div className="card p-10 text-center text-sm text-[var(--txt-m)]">No team task data available</div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Bar: completed + active per member */}
            <div className="card p-5">
              <p className="text-xs font-semibold text-[var(--txt-2)] uppercase tracking-wider mb-4">Team Productivity</p>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={teamData} margin={{ top: 5, right: 5, left: -20, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: 'var(--txt-m)', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: 'var(--txt-m)', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip />} />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '12px' }} formatter={(v) => <span style={{ color: 'var(--txt-2)' }}>{v}</span>} />
                  <Bar dataKey="completed" name="Completed" fill="#22c55e" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="active" name="Active" fill="#6366f1" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="overdue" name="Overdue" fill="#ef4444" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Workload table */}
            <div className="card p-5">
              <p className="text-xs font-semibold text-[var(--txt-2)] uppercase tracking-wider mb-4">Workload Summary</p>
              <div className="space-y-3">
                {teamData.map((m) => {
                  const pct = m.total === 0 ? 0 : Math.round((m.completed / m.total) * 100);
                  const workloadColor =
                    m.total === 0 ? 'var(--txt-m)' :
                    m.total <= 2 ? 'var(--success)' :
                    m.total <= 4 ? 'var(--accent)' : 'var(--danger)';
                  return (
                    <div key={m.name}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-medium text-[var(--txt-2)]">{m.name}</span>
                        <div className="flex items-center gap-3 text-[10px] text-[var(--txt-m)]">
                          <span className="text-[var(--success)]">{m.completed} done</span>
                          {m.overdue > 0 && <span className="text-[var(--danger)]">{m.overdue} overdue</span>}
                          <span className="font-bold text-[var(--txt)]">{pct}%</span>
                        </div>
                      </div>
                      <div className="h-1.5 bg-[var(--surface-el)] rounded-full overflow-hidden">
                        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, backgroundColor: workloadColor }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
