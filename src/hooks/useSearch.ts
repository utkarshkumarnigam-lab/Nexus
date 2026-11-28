import { useMemo } from 'react';
import { useDashboardStore } from '@/stores';
import { ACTIVITIES } from '@/data';

export function useSearch() {
  const { searchQuery, tasks } = useDashboardStore();

  const filteredTasks = useMemo(() => {
    if (!searchQuery.trim()) return tasks;
    const q = searchQuery.toLowerCase();
    return tasks.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.projectName.toLowerCase().includes(q) ||
        t.assignee.name.toLowerCase().includes(q) ||
        t.tags.some((tag) => tag.toLowerCase().includes(q))
    );
  }, [searchQuery, tasks]);

  const filteredActivities = useMemo(() => {
    if (!searchQuery.trim()) return ACTIVITIES;
    const q = searchQuery.toLowerCase();
    return ACTIVITIES.filter(
      (a) =>
        a.description.toLowerCase().includes(q) ||
        a.user.name.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  return { filteredTasks, filteredActivities, searchQuery };
}
