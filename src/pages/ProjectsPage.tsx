import React, { useState, useMemo } from 'react';
import { Plus, Search, SlidersHorizontal, FolderKanban, X } from 'lucide-react';
import { ProjectCard } from '@/components/projects/ProjectCard';
import { ProjectForm } from '@/components/projects/ProjectForm';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Button } from '@/components/ui/Button';
import { useDashboardStore, useModalStore, useToastStore } from '@/stores';
import type { ProjectStatus } from '@/types';
import { cn } from '@/utils';

type SortKey = 'dueDate' | 'name' | 'progress' | 'priority';

const PRIORITY_ORDER: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 };
const STATUS_TABS: { value: ProjectStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'planning', label: 'Planning' },
  { value: 'active', label: 'Active' },
  { value: 'paused', label: 'On Hold' },
  { value: 'completed', label: 'Completed' },
];

export const ProjectsPage: React.FC = () => {
  const { projects, deleteProject } = useDashboardStore();
  const { showToast } = useToastStore();
  const { openCreateProject, openEditProject, editProjectId, createProjectOpen, closeAllModals } = useModalStore();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | 'all'>('all');
  const [sortKey, setSortKey] = useState<SortKey>('dueDate');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    let list = [...projects];
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)
      );
    }
    if (statusFilter !== 'all') {
      list = list.filter((p) => p.status === statusFilter);
    }
    list.sort((a, b) => {
      switch (sortKey) {
        case 'name': return a.name.localeCompare(b.name);
        case 'progress': return b.progress - a.progress;
        case 'priority': return (PRIORITY_ORDER[a.priority] ?? 9) - (PRIORITY_ORDER[b.priority] ?? 9);
        case 'dueDate':
        default:
          return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      }
    });
    return list;
  }, [projects, search, statusFilter, sortKey]);

  const projectToDelete = projects.find((p) => p.id === deleteId);

  const handleConfirmDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    await new Promise((r) => setTimeout(r, 400));
    deleteProject(deleteId);
    showToast(`Project "${projectToDelete?.name}" deleted`, 'success');
    setDeleting(false);
    setDeleteId(null);
  };

  const isFormOpen = createProjectOpen || editProjectId !== null;

  return (
    <div className="flex flex-col h-full animate-fade-in">
      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-6 pt-6 pb-0">
        <div>
          <h1 className="text-xl font-bold text-[var(--txt)]">Projects</h1>
          <p className="text-sm text-[var(--txt-m)] mt-0.5">
            {projects.length} project{projects.length !== 1 ? 's' : ''} total
          </p>
        </div>
        <Button variant="primary" size="md" leftIcon={<Plus size={15} />} onClick={openCreateProject}>
          New Project
        </Button>
      </div>

      {/* ── Filter Bar ── */}
      <div className="px-6 pt-4 pb-0">
        {/* Search + Sort row */}
        <div className="flex flex-wrap items-center gap-3 mb-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--txt-m)] pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects…"
              className="w-full pl-9 pr-4 py-2 rounded-lg text-sm bg-[var(--surface-el)] border border-[var(--border)] text-[var(--txt)] placeholder:text-[var(--txt-m)] outline-none focus:border-[var(--accent)] transition-colors"
              aria-label="Search projects"
            />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--txt-m)] hover:text-[var(--txt)]">
                <X size={13} />
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <SlidersHorizontal size={13} className="text-[var(--txt-m)]" />
            <select
              value={sortKey}
              onChange={(e) => setSortKey(e.target.value as SortKey)}
              className="px-3 py-2 rounded-lg text-sm bg-[var(--surface-el)] border border-[var(--border)] text-[var(--txt)] outline-none focus:border-[var(--accent)] cursor-pointer transition-colors"
              aria-label="Sort projects"
            >
              <option value="dueDate">Sort: Due Date</option>
              <option value="name">Sort: Name</option>
              <option value="progress">Sort: Progress</option>
              <option value="priority">Sort: Priority</option>
            </select>
          </div>
        </div>

        {/* Status tabs */}
        <div className="flex gap-1 overflow-x-auto pb-1 no-scrollbar">
          {STATUS_TABS.map((tab) => {
            const count = tab.value === 'all' ? projects.length : projects.filter((p) => p.status === tab.value).length;
            return (
              <button
                key={tab.value}
                onClick={() => setStatusFilter(tab.value)}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all duration-150',
                  statusFilter === tab.value
                    ? 'bg-[var(--accent)] text-white shadow-sm'
                    : 'text-[var(--txt-2)] hover:bg-[var(--surface-el)] hover:text-[var(--txt)]'
                )}
              >
                {tab.label}
                <span className={cn(
                  'rounded-full px-1.5 py-0 text-[10px] font-semibold',
                  statusFilter === tab.value ? 'bg-white/20' : 'bg-[var(--surface-el)]'
                )}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Project Grid ── */}
      <div className="flex-1 overflow-auto px-6 py-4">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-14 h-14 rounded-2xl bg-[var(--surface-el)] border border-[var(--border)] flex items-center justify-center mb-4">
              <FolderKanban size={24} className="text-[var(--txt-m)]" />
            </div>
            <h3 className="text-sm font-semibold text-[var(--txt)] mb-1">No projects found</h3>
            <p className="text-sm text-[var(--txt-m)] mb-4">
              {search || statusFilter !== 'all'
                ? 'Try adjusting your filters'
                : 'Create your first project to get started'}
            </p>
            {!search && statusFilter === 'all' && (
              <Button variant="primary" size="sm" leftIcon={<Plus size={14} />} onClick={openCreateProject}>
                New Project
              </Button>
            )}
          </div>
        ) : (
          <>
            <p className="text-xs text-[var(--txt-m)] mb-4">
              {filtered.length} project{filtered.length !== 1 ? 's' : ''}
              {(search || statusFilter !== 'all') ? ' matching filters' : ''}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {filtered.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  onEdit={(id) => openEditProject(id)}
                  onDelete={(id) => setDeleteId(id)}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* ── Modals ── */}
      {isFormOpen && (
        <ProjectForm
          projectId={editProjectId}
          onClose={closeAllModals}
        />
      )}

      <ConfirmDialog
        isOpen={deleteId !== null}
        title="Delete Project"
        description={`Are you sure you want to delete "${projectToDelete?.name}"? All related tasks will also be deleted. This action cannot be undone.`}
        confirmLabel="Delete Project"
        variant="danger"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
};
