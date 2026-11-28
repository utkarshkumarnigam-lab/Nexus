import React, { useState, useMemo } from 'react';
import { Plus, Search, ArrowUpDown, CheckSquare, X, ChevronUp, ChevronDown } from 'lucide-react';
import { TaskRow } from '@/components/tasks/TaskRow';
import { TaskForm } from '@/components/tasks/TaskForm';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Button } from '@/components/ui/Button';
import { useDashboardStore, useModalStore, useToastStore } from '@/stores';
import { USERS } from '@/data';
import type { TaskStatus, Priority } from '@/types';

type SortKey = 'dueDate' | 'priority' | 'createdAt' | 'title';
const PRIORITY_ORDER: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 };

export const TasksPage: React.FC = () => {
  const { tasks, projects, deleteTask } = useDashboardStore();
  const { showToast } = useToastStore();
  const { createTaskOpen, editTaskId, createTaskProjectId, openCreateTask, openEditTask, closeAllModals } = useModalStore();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'all'>('all');
  const [priorityFilter, setPriorityFilter] = useState<Priority | 'all'>('all');
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('all');
  const [sortKey, setSortKey] = useState<SortKey>('dueDate');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortOrder((o) => (o === 'asc' ? 'desc' : 'asc'));
    else { setSortKey(key); setSortOrder('asc'); }
  };

  const filtered = useMemo(() => {
    let list = [...tasks];
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.projectName.toLowerCase().includes(q) ||
          t.assignee.name.toLowerCase().includes(q)
      );
    }
    if (statusFilter !== 'all') list = list.filter((t) => t.status === statusFilter);
    if (priorityFilter !== 'all') list = list.filter((t) => t.priority === priorityFilter);
    if (projectFilter !== 'all') list = list.filter((t) => t.projectId === projectFilter);
    if (assigneeFilter !== 'all') list = list.filter((t) => t.assignee.id === assigneeFilter);

    list.sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case 'title': cmp = a.title.localeCompare(b.title); break;
        case 'priority': cmp = (PRIORITY_ORDER[a.priority] ?? 9) - (PRIORITY_ORDER[b.priority] ?? 9); break;
        case 'createdAt': cmp = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(); break;
        case 'dueDate':
        default:
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          cmp = new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      }
      return sortOrder === 'asc' ? cmp : -cmp;
    });
    return list;
  }, [tasks, search, statusFilter, priorityFilter, projectFilter, assigneeFilter, sortKey, sortOrder]);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const overdueTasks = filtered.filter((t) => {
    if (t.status === 'done' || !t.dueDate) return false;
    const d = new Date(t.dueDate); d.setHours(0, 0, 0, 0);
    return d < today;
  });
  const nonOverdueTasks = filtered.filter((t) => !overdueTasks.includes(t));

  const taskToDelete = tasks.find((t) => t.id === deleteId);

  const handleConfirmDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    await new Promise((r) => setTimeout(r, 400));
    deleteTask(deleteId);
    showToast(`Task "${taskToDelete?.title}" deleted`, 'success');
    setDeleting(false);
    setDeleteId(null);
  };

  const isFormOpen = createTaskOpen || editTaskId !== null;

  const SortIcon = ({ col }: { col: SortKey }) => {
    if (sortKey !== col) return <ArrowUpDown size={12} className="text-[var(--txt-m)] opacity-50" />;
    return sortOrder === 'asc'
      ? <ChevronUp size={12} className="text-[var(--accent)]" />
      : <ChevronDown size={12} className="text-[var(--accent)]" />;
  };

  const clearFilters = () => {
    setSearch(''); setStatusFilter('all'); setPriorityFilter('all');
    setProjectFilter('all'); setAssigneeFilter('all');
  };
  const hasFilters = search || statusFilter !== 'all' || priorityFilter !== 'all' || projectFilter !== 'all' || assigneeFilter !== 'all';

  return (
    <div className="flex flex-col h-full animate-fade-in">
      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-6 pt-6 pb-4">
        <div>
          <h1 className="text-xl font-bold text-[var(--txt)]">My Tasks</h1>
          <p className="text-sm text-[var(--txt-m)] mt-0.5">
            {tasks.length} task{tasks.length !== 1 ? 's' : ''} total · {tasks.filter(t => t.status !== 'done').length} open
          </p>
        </div>
        <Button variant="primary" size="md" leftIcon={<Plus size={15} />} onClick={() => openCreateTask()}>
          New Task
        </Button>
      </div>

      {/* ── Filter Bar ── */}
      <div className="px-6 pb-4 border-b border-[var(--border)]">
        {/* Search */}
        <div className="relative mb-3">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--txt-m)] pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks, projects, assignees…"
            className="w-full pl-9 pr-4 py-2 rounded-lg text-sm bg-[var(--surface-el)] border border-[var(--border)] text-[var(--txt)] placeholder:text-[var(--txt-m)] outline-none focus:border-[var(--accent)] transition-colors"
            aria-label="Search tasks"
          />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--txt-m)] hover:text-[var(--txt)]">
              <X size={13} />
            </button>
          )}
        </div>

        {/* Filter dropdowns */}
        <div className="flex flex-wrap gap-2 items-center">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as TaskStatus | 'all')}
            className="px-3 py-1.5 rounded-lg text-xs bg-[var(--surface-el)] border border-[var(--border)] text-[var(--txt)] outline-none focus:border-[var(--accent)] cursor-pointer transition-colors"
            aria-label="Filter by status"
          >
            <option value="all">All Statuses</option>
            <option value="todo">To Do</option>
            <option value="in_progress">In Progress</option>
            <option value="review">In Review</option>
            <option value="done">Completed</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as Priority | 'all')}
            className="px-3 py-1.5 rounded-lg text-xs bg-[var(--surface-el)] border border-[var(--border)] text-[var(--txt)] outline-none focus:border-[var(--accent)] cursor-pointer transition-colors"
            aria-label="Filter by priority"
          >
            <option value="all">All Priorities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg text-xs bg-[var(--surface-el)] border border-[var(--border)] text-[var(--txt)] outline-none focus:border-[var(--accent)] cursor-pointer transition-colors"
            aria-label="Filter by project"
          >
            <option value="all">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>

          <select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg text-xs bg-[var(--surface-el)] border border-[var(--border)] text-[var(--txt)] outline-none focus:border-[var(--accent)] cursor-pointer transition-colors"
            aria-label="Filter by assignee"
          >
            <option value="all">All Assignees</option>
            {USERS.map((u) => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </select>

          {hasFilters && (
            <button
              onClick={clearFilters}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-[var(--danger)] hover:bg-[#1c0505] border border-[var(--danger)]/20 transition-colors"
            >
              <X size={11} /> Clear filters
            </button>
          )}
        </div>
      </div>

      {/* ── Task Table ── */}
      <div className="flex-1 overflow-auto px-6 py-4">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-14 h-14 rounded-2xl bg-[var(--surface-el)] border border-[var(--border)] flex items-center justify-center mb-4">
              <CheckSquare size={24} className="text-[var(--txt-m)]" />
            </div>
            <h3 className="text-sm font-semibold text-[var(--txt)] mb-1">No tasks found</h3>
            <p className="text-sm text-[var(--txt-m)] mb-4">
              {hasFilters ? 'Try adjusting your filters' : 'Create your first task to get started'}
            </p>
            {!hasFilters && (
              <Button variant="primary" size="sm" leftIcon={<Plus size={14} />} onClick={() => openCreateTask()}>
                New Task
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {/* Overdue section */}
            {overdueTasks.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-[var(--danger)] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--danger)]" />
                  Overdue · {overdueTasks.length}
                </h3>
                <TaskTable tasks={overdueTasks} onEdit={openEditTask} onDelete={setDeleteId} SortIcon={SortIcon} toggleSort={toggleSort} />
              </div>
            )}

            {/* Remaining tasks */}
            {nonOverdueTasks.length > 0 && (
              <div>
                {overdueTasks.length > 0 && (
                  <h3 className="text-xs font-semibold text-[var(--txt-m)] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--txt-m)]" />
                    Upcoming & Active · {nonOverdueTasks.length}
                  </h3>
                )}
                <TaskTable tasks={nonOverdueTasks} onEdit={openEditTask} onDelete={setDeleteId} SortIcon={SortIcon} toggleSort={toggleSort} />
              </div>
            )}

            <p className="text-xs text-[var(--txt-m)] pb-2">{filtered.length} task{filtered.length !== 1 ? 's' : ''} shown</p>
          </div>
        )}
      </div>

      {/* ── Modals ── */}
      {isFormOpen && (
        <TaskForm
          taskId={editTaskId}
          preProjectId={createTaskProjectId}
          onClose={closeAllModals}
        />
      )}

      <ConfirmDialog
        isOpen={deleteId !== null}
        title="Delete Task"
        description={`Are you sure you want to delete "${taskToDelete?.title}"? This action cannot be undone.`}
        confirmLabel="Delete Task"
        variant="danger"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
};

// ── Extracted table so it can be reused for both sections ─────────────────────

interface TaskTableProps {
  tasks: ReturnType<typeof useDashboardStore.getState>['tasks'];
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  SortIcon: React.FC<{ col: 'dueDate' | 'priority' | 'createdAt' | 'title' }>;
  toggleSort: (k: 'dueDate' | 'priority' | 'createdAt' | 'title') => void;
}

const TaskTable: React.FC<TaskTableProps> = ({ tasks, onEdit, onDelete, SortIcon, toggleSort }) => (
  <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl overflow-hidden">
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px]">
        <thead>
          <tr className="bg-[var(--surface-el)] border-b border-[var(--border)]">
            <th className="px-4 py-2.5 text-left">
              <button onClick={() => toggleSort('title')} className="flex items-center gap-1 text-xs font-medium text-[var(--txt-m)] uppercase tracking-wider hover:text-[var(--txt)] transition-colors">
                Task <SortIcon col="title" />
              </button>
            </th>
            <th className="px-4 py-2.5 text-left hidden md:table-cell">
              <span className="text-xs font-medium text-[var(--txt-m)] uppercase tracking-wider">Project</span>
            </th>
            <th className="px-4 py-2.5 text-left hidden lg:table-cell">
              <span className="text-xs font-medium text-[var(--txt-m)] uppercase tracking-wider">Assignee</span>
            </th>
            <th className="px-4 py-2.5 text-left hidden sm:table-cell">
              <button onClick={() => toggleSort('priority')} className="flex items-center gap-1 text-xs font-medium text-[var(--txt-m)] uppercase tracking-wider hover:text-[var(--txt)] transition-colors">
                Priority <SortIcon col="priority" />
              </button>
            </th>
            <th className="px-4 py-2.5 text-left">
              <span className="text-xs font-medium text-[var(--txt-m)] uppercase tracking-wider">Status</span>
            </th>
            <th className="px-4 py-2.5 text-left hidden sm:table-cell">
              <button onClick={() => toggleSort('dueDate')} className="flex items-center gap-1 text-xs font-medium text-[var(--txt-m)] uppercase tracking-wider hover:text-[var(--txt)] transition-colors">
                Due <SortIcon col="dueDate" />
              </button>
            </th>
            <th className="px-4 py-2.5 w-20">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => (
            <TaskRow key={task.id} task={task} onEdit={onEdit} onDelete={onDelete} />
          ))}
        </tbody>
      </table>
    </div>
  </div>
);
