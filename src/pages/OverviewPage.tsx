import React from 'react';
import { Plus, Sparkles } from 'lucide-react';
import { StatCard } from '@/components/dashboard/StatCard';
import { AnalyticsChart } from '@/components/dashboard/AnalyticsChart';
import { ActivityFeed } from '@/components/dashboard/ActivityFeed';
import { UpcomingDeadlines } from '@/components/dashboard/DeadlineCard';
import { CreateProjectModal } from '@/components/dashboard/CreateProjectModal';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { useModalStore, useUserStore, useDashboardStore, useDashboardStats } from '@/stores';
import { useSearch } from '@/hooks/useSearch';
import { getGreeting, formatCurrentDate } from '@/utils';
import type { StatCard as StatCardType } from '@/types';

export const OverviewPage: React.FC = () => {
  const { openCreateProject } = useModalStore();
  const { currentUser } = useUserStore();
  const { searchQuery } = useDashboardStore();
  const { filteredTasks, filteredActivities } = useSearch();
  const { totalProjects, activeTasks, completedTasks, overdueTasks } = useDashboardStats();

  const greeting = getGreeting();
  const currentDate = formatCurrentDate();
  const hasSearch = searchQuery.trim().length > 0;

  const STAT_CARDS: StatCardType[] = [
    {
      id: 'total-projects',
      label: 'Total Projects',
      value: totalProjects,
      change: 25,
      changeLabel: 'vs last month',
      trend: 'up',
      icon: 'FolderKanban',
      color: 'accent',
    },
    {
      id: 'active-tasks',
      label: 'Active Tasks',
      value: activeTasks,
      change: 12,
      changeLabel: 'vs last week',
      trend: 'up',
      icon: 'CheckSquare',
      color: 'success',
    },
    {
      id: 'completed-tasks',
      label: 'Completed',
      value: completedTasks,
      change: 8,
      changeLabel: 'vs last month',
      trend: 'up',
      icon: 'Trophy',
      color: 'warning',
    },
    {
      id: 'overdue-tasks',
      label: 'Overdue',
      value: overdueTasks,
      change: overdueTasks === 0 ? 0 : -40,
      changeLabel: 'vs last week',
      trend: overdueTasks === 0 ? 'neutral' : 'down',
      icon: 'AlertTriangle',
      color: 'danger',
    },
  ];

  return (
    <div className="p-6 lg:p-8 max-w-[1400px] mx-auto animate-fade-in">

      {/* ── Welcome Section ── */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-4">
          <Avatar name={currentUser.name} size="lg" />
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <Sparkles size={14} className="text-[var(--warning)]" />
              <span className="text-xs text-[var(--txt-m)] font-medium">{currentDate}</span>
            </div>
            <h1 className="text-2xl font-bold text-[var(--txt)] tracking-tight">
              {greeting},{' '}
              <span className="text-[var(--accent)]">{currentUser.name.split(' ')[0]}</span>
            </h1>
            <p className="text-sm text-[var(--txt-2)] mt-0.5">
              {currentUser.role} · {currentUser.department}
            </p>
          </div>
        </div>
        <Button
          variant="primary"
          size="md"
          leftIcon={<Plus size={15} />}
          onClick={openCreateProject}
        >
          Create Project
        </Button>
      </section>

      {/* ── Search Results Banner ── */}
      {hasSearch && (
        <div className="mb-6 px-4 py-3 rounded-xl bg-[var(--accent-s)] border border-[var(--accent)]/20 text-sm text-[var(--accent)] font-medium animate-fade-in">
          Showing results for &ldquo;{searchQuery}&rdquo; — {filteredTasks.length} tasks, {filteredActivities.length} activities
        </div>
      )}

      {/* ── Stat Cards ── */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8" aria-label="Statistics overview">
        {STAT_CARDS.map((card) => (
          <StatCard key={card.id} card={card} />
        ))}
      </section>

      {/* ── Analytics Chart (full width) ── */}
      <section className="mb-8" aria-label="Analytics">
        <AnalyticsChart />
      </section>

      {/* ── Activity + Deadlines ── */}
      <section
        className="grid grid-cols-1 lg:grid-cols-2 gap-6"
        aria-label="Activity and deadlines"
      >
        <ActivityFeed activities={filteredActivities.slice(0, 8)} />
        <UpcomingDeadlines tasks={filteredTasks.filter((t) => t.status !== 'done')} />
      </section>

      {/* Create Project Modal */}
      <CreateProjectModal />
    </div>
  );
};
