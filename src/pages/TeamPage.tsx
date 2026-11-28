import React, { useState, useMemo } from 'react';
import { Users, Plus, Search, ChevronDown, X } from 'lucide-react';
import { MemberCard } from '@/components/team/MemberCard';
import { MemberForm } from '@/components/team/MemberForm';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Button } from '@/components/ui/Button';
import { useTeamStore, useDashboardStore, useToastStore } from '@/stores';
import { cn } from '@/utils';
import type { MemberDepartment, MemberStatus } from '@/types';

type SortKey = 'name' | 'workload';

const DEPARTMENTS: (MemberDepartment | 'all')[] = [
  'all', 'Engineering', 'Design', 'Product', 'Quality', 'Quality Assurance', 'Infrastructure',
];

export const TeamPage: React.FC = () => {
  const { members, deactivateMember, reactivateMember, deleteMember } = useTeamStore();
  const { tasks } = useDashboardStore();
  const { showToast } = useToastStore();

  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState<MemberDepartment | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<MemberStatus | 'all'>('all');
  const [sortKey, setSortKey] = useState<SortKey>('name');
  const [editId, setEditId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [confirmDeactivateId, setConfirmDeactivateId] = useState<string | null>(null);

  // Compute per-member task stats
  const memberStats = useMemo(() => {
    const map: Record<string, { total: number; completed: number }> = {};
    for (const t of tasks) {
      const id = t.assignee.id;
      if (!map[id]) map[id] = { total: 0, completed: 0 };
      map[id].total++;
      if (t.status === 'done') map[id].completed++;
    }
    return map;
  }, [tasks]);

  const filtered = useMemo(() => {
    let list = [...members];
    if (search) list = list.filter((m) => m.name.toLowerCase().includes(search.toLowerCase()) || m.email.toLowerCase().includes(search.toLowerCase()));
    if (deptFilter !== 'all') list = list.filter((m) => m.department === deptFilter);
    if (statusFilter !== 'all') list = list.filter((m) => m.status === statusFilter);
    list.sort((a, b) => {
      if (sortKey === 'name') return a.name.localeCompare(b.name);
      const wa = memberStats[a.id]?.total ?? 0;
      const wb = memberStats[b.id]?.total ?? 0;
      return wb - wa;
    });
    return list;
  }, [members, search, deptFilter, statusFilter, sortKey, memberStats]);

  const hasFilters = search || deptFilter !== 'all' || statusFilter !== 'all';

  const handleDelete = () => {
    if (!deleteId) return;
    const m = members.find((x) => x.id === deleteId);
    deleteMember(deleteId);
    showToast(`${m?.name ?? 'Member'} removed`, 'success');
    setDeleteId(null);
  };

  const handleDeactivate = () => {
    if (!confirmDeactivateId) return;
    const m = members.find((x) => x.id === confirmDeactivateId);
    deactivateMember(confirmDeactivateId);
    showToast(`${m?.name ?? 'Member'} deactivated`, 'warning');
    setConfirmDeactivateId(null);
  };

  const selectClass = cn(
    'h-9 px-3 pr-8 rounded-lg text-xs font-medium appearance-none',
    'bg-[var(--surface-el)] border border-[var(--border)] text-[var(--txt)]',
    'outline-none focus:border-[var(--accent)] transition-colors cursor-pointer'
  );

  return (
    <div className="p-6 lg:p-8 max-w-[1400px] mx-auto animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[var(--accent-s)] flex items-center justify-center">
            <Users size={18} className="text-[var(--accent)]" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[var(--txt)]">Team</h1>
            <p className="text-xs text-[var(--txt-m)] mt-0.5">{members.filter((m) => m.status === 'active').length} active · {members.length} total</p>
          </div>
        </div>
        <Button variant="primary" size="sm" leftIcon={<Plus size={15} />} onClick={() => { setCreateOpen(true); setEditId(null); }}>
          Add Member
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2 mb-6">
        <div className="relative flex-1 min-w-[180px] max-w-xs">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--txt-m)]" />
          <input
            type="text"
            placeholder="Search members…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={cn(
              'w-full h-9 pl-8 pr-3 rounded-lg text-xs',
              'bg-[var(--surface-el)] border border-[var(--border)] text-[var(--txt)]',
              'placeholder:text-[var(--txt-m)] outline-none focus:border-[var(--accent)] transition-colors'
            )}
          />
        </div>

        <div className="relative">
          <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value as typeof deptFilter)} className={selectClass} aria-label="Filter by department">
            {DEPARTMENTS.map((d) => <option key={d} value={d}>{d === 'all' ? 'All Departments' : d}</option>)}
          </select>
          <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--txt-m)] pointer-events-none" />
        </div>

        <div className="relative">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)} className={selectClass} aria-label="Filter by status">
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
          <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--txt-m)] pointer-events-none" />
        </div>

        <div className="relative">
          <select value={sortKey} onChange={(e) => setSortKey(e.target.value as SortKey)} className={selectClass} aria-label="Sort members">
            <option value="name">Sort: Name</option>
            <option value="workload">Sort: Workload</option>
          </select>
          <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--txt-m)] pointer-events-none" />
        </div>

        {hasFilters && (
          <button
            onClick={() => { setSearch(''); setDeptFilter('all'); setStatusFilter('all'); }}
            className="h-9 flex items-center gap-1.5 px-3 rounded-lg text-xs font-medium text-[var(--txt-m)] hover:text-[var(--txt)] bg-[var(--surface-el)] border border-[var(--border)] transition-colors"
          >
            <X size={13} /> Clear
          </button>
        )}
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-20">
          <div className="w-14 h-14 rounded-2xl bg-[var(--surface-el)] border border-[var(--border)] flex items-center justify-center mx-auto mb-4">
            <Users size={24} className="text-[var(--txt-m)]" />
          </div>
          <p className="text-sm text-[var(--txt-2)]">No members found</p>
          <p className="text-xs text-[var(--txt-m)] mt-1">Try adjusting your filters</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((m) => (
            <MemberCard
              key={m.id}
              member={m}
              taskCount={memberStats[m.id]?.total ?? 0}
              completedCount={memberStats[m.id]?.completed ?? 0}
              onEdit={(id) => { setEditId(id); setCreateOpen(false); }}
              onDeactivate={(id) => setConfirmDeactivateId(id)}
              onReactivate={(id) => { reactivateMember(id); showToast(`${m.name} reactivated`, 'success'); }}
              onDelete={(id) => setDeleteId(id)}
            />
          ))}
        </div>
      )}

      {/* Modals */}
      {(createOpen || editId !== null) && (
        <MemberForm memberId={editId} onClose={() => { setCreateOpen(false); setEditId(null); }} />
      )}

      <ConfirmDialog
        isOpen={!!deleteId}
        title="Remove Team Member"
        description={`Remove "${members.find((m) => m.id === deleteId)?.name ?? 'this member'}" from the team? Their task history will be preserved.`}
        confirmLabel="Remove"
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />

      <ConfirmDialog
        isOpen={!!confirmDeactivateId}
        title="Deactivate Member"
        description={`Deactivate "${members.find((m) => m.id === confirmDeactivateId)?.name ?? 'this member'}"? They will not be assignable to new tasks.`}
        confirmLabel="Deactivate"
        variant="danger"
        onConfirm={handleDeactivate}
        onCancel={() => setConfirmDeactivateId(null)}
      />
    </div>
  );
};
