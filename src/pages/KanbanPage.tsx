import React, { useState, useMemo } from 'react';
import {
  LayoutGrid,
  Plus,
  Search,
  X,
  Clock,
  ChevronDown,
} from 'lucide-react';
import { KanbanBoard } from '@/components/kanban/KanbanBoard';
import { TaskForm } from '@/components/tasks/TaskForm';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Button } from '@/components/ui/Button';
import { useDashboardStore, useToastStore } from '@/stores';
import { USERS } from '@/data';
import { cn } from '@/utils';
import type { KanbanFilters, Priority } from '@/types';

const DEFAULT_FILTERS: KanbanFilters = {
  search: '',
  projectId: 'all',
  priority: 'all',
  assigneeId: 'all',
  overdueOnly: false,
};

const PRIORITY_OPTIONS: { value: Priority | 'all'; label: string }[] = [
  { value: 'all', label: 'All Priorities' },
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
];

// Mobile: single column view tabs
const COLUMN_TABS = [
  { id: 'todo' as const, label: 'To Do', color: '#6366f1' },
  { id: 'in_progress' as const, label: 'In Progress', color: '#f59e0b' },
  { id: 'review' as const, label: 'In Review', color: '#8b5cf6' },
  { id: 'done' as const, label: 'Done', color: '#22c55e' },
];

export const KanbanPage: React.FC = () => {
  const { tasks, projects, deleteTask } = useDashboardStore();
  const { showToast } = useToastStore();

  const [filters, setFilters] = useState<KanbanFilters>(DEFAULT_FILTERS);
  const [editTaskId, setEditTaskId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [mobileCol, setMobileCol] = useState<typeof COLUMN_TABS[number]['id']>('todo');

  const setFilter = <K extends keyof KanbanFilters>(key: K, value: KanbanFilters[K]) => {
    setFilters((f) => ({ ...f, [key]: value }));
  };

  const hasActiveFilters =
    filters.search !== '' ||
    filters.projectId !== 'all' ||
    filters.priority !== 'all' ||
    filters.assigneeId !== 'all' ||
    filters.overdueOnly;

  const totalTasks = tasks.length;

  // Unique assignees from tasks for filter dropdown
  const assigneeOptions = useMemo(() => {
    const seen = new Set<string>();
    return USERS.filter((u) => {
      if (seen.has(u.id)) return false;
      seen.add(u.id);
      return true;
    });
  }, []);

  function handleEdit(id: string) {
    setEditTaskId(id);
    setCreateOpen(false);
  }

  function handleDeleteConfirm() {
    if (!deleteId) return;
    const task = tasks.find((t) => t.id === deleteId);
    deleteTask(deleteId);
    showToast(`Task "${task?.title ?? ''}" deleted`, 'success');
    setDeleteId(null);
  }

  function handleClose() {
    setEditTaskId(null);
    setCreateOpen(false);
  }

  const selectClass = cn(
    'h-9 px-3 pr-8 rounded-lg text-xs font-medium',
    'bg-[var(--surface-el)] border border-[var(--border)] text-[var(--txt)]',
    'outline-none focus:border-[var(--accent)] transition-colors cursor-pointer',
    'appearance-none'
  );

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Page header */}
      <div className="flex items-center justify-between gap-4 mb-5 flex-wrap shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[var(--accent-s)] flex items-center justify-center">
            <LayoutGrid size={18} className="text-[var(--accent)]" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[var(--txt)]">Kanban Board</h1>
            <p className="text-xs text-[var(--txt-m)] mt-0.5">{totalTasks} tasks across all columns</p>
          </div>
        </div>

        <Button
          variant="primary"
          size="sm"
          leftIcon={<Plus size={15} />}
          onClick={() => { setCreateOpen(true); setEditTaskId(null); }}
        >
          New Task
        </Button>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-2 mb-4 shrink-0">
        {/* Search */}
        <div className="relative flex-1 min-w-[180px] max-w-xs">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--txt-m)]" />
          <input
            type="text"
            placeholder="Search tasks…"
            value={filters.search}
            onChange={(e) => setFilter('search', e.target.value)}
            className={cn(
              'w-full h-9 pl-8 pr-3 rounded-lg text-xs',
              'bg-[var(--surface-el)] border border-[var(--border)] text-[var(--txt)]',
              'placeholder:text-[var(--txt-m)] outline-none focus:border-[var(--accent)] transition-colors'
            )}
          />
        </div>

        {/* Project filter */}
        <div className="relative">
          <select
            value={filters.projectId}
            onChange={(e) => setFilter('projectId', e.target.value)}
            className={selectClass}
            aria-label="Filter by project"
          >
            <option value="all">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--txt-m)] pointer-events-none" />
        </div>

        {/* Priority filter */}
        <div className="relative">
          <select
            value={filters.priority}
            onChange={(e) => setFilter('priority', e.target.value as KanbanFilters['priority'])}
            className={selectClass}
            aria-label="Filter by priority"
          >
            {PRIORITY_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--txt-m)] pointer-events-none" />
        </div>

        {/* Assignee filter */}
        <div className="relative">
          <select
            value={filters.assigneeId}
            onChange={(e) => setFilter('assigneeId', e.target.value)}
            className={selectClass}
            aria-label="Filter by assignee"
          >
            <option value="all">All Assignees</option>
            {assigneeOptions.map((u) => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </select>
          <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--txt-m)] pointer-events-none" />
        </div>

        {/* Overdue toggle */}
        <button
          onClick={() => setFilter('overdueOnly', !filters.overdueOnly)}
          className={cn(
            'h-9 flex items-center gap-1.5 px-3 rounded-lg text-xs font-medium',
            'border transition-all duration-150',
            filters.overdueOnly
              ? 'bg-[#1c0505] border-[var(--danger)] text-[var(--danger)]'
              : 'bg-[var(--surface-el)] border-[var(--border)] text-[var(--txt-2)] hover:border-[var(--danger)] hover:text-[var(--danger)]'
          )}
          aria-pressed={filters.overdueOnly}
          aria-label="Show overdue tasks only"
        >
          <Clock size={13} />
          Overdue
        </button>

        {/* Clear filters */}
        {hasActiveFilters && (
          <button
            onClick={() => setFilters(DEFAULT_FILTERS)}
            className="h-9 flex items-center gap-1.5 px-3 rounded-lg text-xs font-medium text-[var(--txt-m)] hover:text-[var(--txt)] bg-[var(--surface-el)] border border-[var(--border)] transition-colors"
            aria-label="Clear all filters"
          >
            <X size={13} />
            Clear
          </button>
        )}
      </div>

      {/* Mobile column tab switcher */}
      <div className="flex gap-1 mb-3 md:hidden shrink-0 overflow-x-auto pb-1">
        {COLUMN_TABS.map((col) => (
          <button
            key={col.id}
            onClick={() => setMobileCol(col.id)}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors border',
              mobileCol === col.id
                ? 'text-white border-transparent'
                : 'bg-[var(--surface-el)] border-[var(--border)] text-[var(--txt-2)] hover:text-[var(--txt)]'
            )}
            style={mobileCol === col.id ? { backgroundColor: col.color, borderColor: col.color } : {}}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
            {col.label}
          </button>
        ))}
      </div>

      {/* Board — desktop: all 4 cols; mobile: single col */}
      <div className="flex-1 overflow-hidden">
        {/* Desktop */}
        <div className="hidden md:block h-full overflow-x-auto overflow-y-hidden">
          <div className="h-full min-w-max">
            <KanbanBoard
              filters={filters}
              onEdit={handleEdit}
              onDelete={(id) => setDeleteId(id)}
              onCardClick={handleEdit}
            />
          </div>
        </div>

        {/* Mobile — single column */}
        <div className="md:hidden h-full overflow-y-auto">
          <KanbanBoard
            filters={{ ...filters, projectId: filters.projectId }}
            onEdit={handleEdit}
            onDelete={(id) => setDeleteId(id)}
            onCardClick={handleEdit}
          />
        </div>
      </div>

      {/* Task create/edit modal */}
      {(createOpen || editTaskId !== null) && (
        <TaskForm
          taskId={editTaskId}
          preProjectId={null}
          onClose={handleClose}
        />
      )}

      {/* Delete confirmation */}
      {deleteId && (
        <ConfirmDialog
          isOpen={!!deleteId}
          title="Delete Task"
          description={`Are you sure you want to delete "${tasks.find((t) => t.id === deleteId)?.title ?? 'this task'}"? This action cannot be undone.`}
          confirmLabel="Delete"
          variant="danger"
          onConfirm={handleDeleteConfirm}
          onCancel={() => setDeleteId(null)}
        />
      )}
    </div>
  );
};
