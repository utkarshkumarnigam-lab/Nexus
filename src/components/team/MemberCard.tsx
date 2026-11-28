import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Briefcase, MoreHorizontal, Pencil, UserX, UserCheck, Trash2 } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/utils';
import type { TeamMember } from '@/types';

interface MemberCardProps {
  member: TeamMember;
  taskCount: number;
  completedCount: number;
  onEdit: (id: string) => void;
  onDeactivate: (id: string) => void;
  onReactivate: (id: string) => void;
  onDelete: (id: string) => void;
}

export const MemberCard: React.FC<MemberCardProps> = ({
  member,
  taskCount,
  completedCount,
  onEdit,
  onDeactivate,
  onReactivate,
  onDelete,
}) => {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = React.useState(false);
  const pct = taskCount === 0 ? 0 : Math.round((completedCount / taskCount) * 100);

  const workloadLabel =
    taskCount === 0 ? 'No tasks' :
    taskCount <= 2 ? 'Light' :
    taskCount <= 4 ? 'Balanced' : 'High';

  const workloadColor =
    taskCount === 0 ? 'var(--txt-m)' :
    taskCount <= 2 ? 'var(--success)' :
    taskCount <= 4 ? 'var(--accent)' : 'var(--danger)';

  return (
    <div
      className={cn(
        'card p-5 hover:border-[var(--border-sub)] transition-all duration-150 group relative',
        member.status === 'inactive' && 'opacity-60'
      )}
    >
      {/* Top row */}
      <div className="flex items-start gap-3 mb-4">
        <button
          onClick={() => navigate(`/team/${member.id}`)}
          className="shrink-0 rounded-full"
          aria-label={`View ${member.name}'s profile`}
        >
          <Avatar name={member.name} size="lg" />
        </button>

        <div className="flex-1 min-w-0">
          <button
            onClick={() => navigate(`/team/${member.id}`)}
            className="text-left w-full"
          >
            <h3 className="text-sm font-semibold text-[var(--txt)] truncate hover:text-[var(--accent)] transition-colors">
              {member.name}
            </h3>
          </button>
          <p className="text-xs text-[var(--txt-2)] truncate">{member.role}</p>
          <div className="flex items-center gap-2 mt-1.5">
            <Badge variant={member.status === 'active' ? 'success' : 'default'} size="sm" dot>
              {member.status === 'active' ? 'Active' : 'Inactive'}
            </Badge>
            <span className="text-[10px] text-[var(--txt-m)]">{member.department}</span>
          </div>
        </div>

        {/* Menu */}
        <div className="relative">
          <button
            onClick={() => setMenuOpen((o) => !o)}
            className="w-7 h-7 rounded flex items-center justify-center text-[var(--txt-m)] hover:text-[var(--txt)] hover:bg-[var(--surface-el)] transition-colors"
            aria-label="Member options"
          >
            <MoreHorizontal size={15} />
          </button>
          {menuOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} aria-hidden="true" />
              <div className="absolute right-0 top-8 z-20 w-44 card shadow-xl py-1 animate-scale-in">
                <button
                  onClick={() => { setMenuOpen(false); navigate(`/team/${member.id}`); }}
                  className="w-full px-3 py-2 text-xs text-left text-[var(--txt-2)] hover:bg-[var(--surface-el)] hover:text-[var(--txt)] flex items-center gap-2 transition-colors"
                >
                  <Briefcase size={12} /> View Profile
                </button>
                <button
                  onClick={() => { setMenuOpen(false); onEdit(member.id); }}
                  className="w-full px-3 py-2 text-xs text-left text-[var(--txt-2)] hover:bg-[var(--surface-el)] hover:text-[var(--txt)] flex items-center gap-2 transition-colors"
                >
                  <Pencil size={12} /> Edit
                </button>
                {member.status === 'active' ? (
                  <button
                    onClick={() => { setMenuOpen(false); onDeactivate(member.id); }}
                    className="w-full px-3 py-2 text-xs text-left text-[var(--warning)] hover:bg-[var(--surface-el)] flex items-center gap-2 transition-colors"
                  >
                    <UserX size={12} /> Deactivate
                  </button>
                ) : (
                  <button
                    onClick={() => { setMenuOpen(false); onReactivate(member.id); }}
                    className="w-full px-3 py-2 text-xs text-left text-[var(--success)] hover:bg-[var(--surface-el)] flex items-center gap-2 transition-colors"
                  >
                    <UserCheck size={12} /> Reactivate
                  </button>
                )}
                <div className="border-t border-[var(--border)] my-1" />
                <button
                  onClick={() => { setMenuOpen(false); onDelete(member.id); }}
                  className="w-full px-3 py-2 text-xs text-left text-[var(--danger)] hover:bg-[#1c0505] flex items-center gap-2 transition-colors"
                >
                  <Trash2 size={12} /> Remove
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Email */}
      <div className="flex items-center gap-1.5 mb-4">
        <Mail size={12} className="text-[var(--txt-m)] shrink-0" />
        <span className="text-xs text-[var(--txt-m)] truncate">{member.email}</span>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2 mb-4 text-center">
        {[
          { label: 'Total', val: taskCount },
          { label: 'Done', val: completedCount },
          { label: 'Active', val: taskCount - completedCount },
        ].map(({ label, val }) => (
          <div key={label} className="bg-[var(--surface-el)] rounded-lg py-2 px-1">
            <p className="text-sm font-bold text-[var(--txt)]">{val}</p>
            <p className="text-[10px] text-[var(--txt-m)]">{label}</p>
          </div>
        ))}
      </div>

      {/* Progress bar */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[10px] text-[var(--txt-m)]">Completion</span>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-semibold" style={{ color: workloadColor }}>{workloadLabel}</span>
            <span className="text-[10px] font-bold text-[var(--txt)]">{pct}%</span>
          </div>
        </div>
        <div className="h-1.5 bg-[var(--surface-el)] rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{ width: `${pct}%`, backgroundColor: workloadColor }}
          />
        </div>
      </div>
    </div>
  );
};
