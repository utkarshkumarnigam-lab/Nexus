import React, { useState, useEffect } from 'react';
import { X, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useTeamStore, useToastStore } from '@/stores';
import { cn, getInitials } from '@/utils';
import type { TeamMember, MemberRole, MemberDepartment, MemberStatus } from '@/types';

const ROLES: MemberRole[] = [
  'Product Manager',
  'Frontend Developer',
  'Backend Developer',
  'UI/UX Designer',
  'QA Engineer',
  'Full-Stack Engineer',
  'DevOps Engineer',
  'Senior Engineer',
  'UX Designer',
];

const DEPARTMENTS: MemberDepartment[] = [
  'Engineering',
  'Design',
  'Product',
  'Quality Assurance',
  'Quality',
  'Infrastructure',
];

interface FormState {
  name: string;
  email: string;
  role: MemberRole;
  department: MemberDepartment;
  status: MemberStatus;
  joinedAt: string;
}

type FormErrors = Partial<Record<keyof FormState, string>>;

function getDefault(): FormState {
  return {
    name: '',
    email: '',
    role: 'Frontend Developer',
    department: 'Engineering',
    status: 'active',
    joinedAt: new Date().toISOString().split('T')[0],
  };
}

function memberToForm(m: TeamMember): FormState {
  return {
    name: m.name,
    email: m.email,
    role: m.role,
    department: m.department,
    status: m.status,
    joinedAt: m.joinedAt,
  };
}

interface MemberFormProps {
  memberId?: string | null;
  onClose: () => void;
}

export const MemberForm: React.FC<MemberFormProps> = ({ memberId, onClose }) => {
  const { members, addMember, updateMember } = useTeamStore();
  const { showToast } = useToastStore();
  const isEdit = memberId != null;
  const existing = isEdit ? members.find((m) => m.id === memberId) : undefined;

  const [form, setForm] = useState<FormState>(existing ? memberToForm(existing) : getDefault());
  const [errors, setErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (existing) setForm(memberToForm(existing));
  }, [memberId]);

  const validate = (): boolean => {
    const e: FormErrors = {};
    if (!form.name.trim()) e.name = 'Name is required';
    if (!form.email.trim()) e.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Invalid email address';
    else {
      const dup = members.find(
        (m) => m.email.toLowerCase() === form.email.toLowerCase() && m.id !== memberId
      );
      if (dup) e.email = 'This email is already in use';
    }
    if (!form.joinedAt) e.joinedAt = 'Join date is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    await new Promise((r) => setTimeout(r, 350));
    const now = new Date().toISOString().split('T')[0];

    if (isEdit && existing) {
      updateMember(existing.id, {
        name: form.name.trim(),
        email: form.email.trim(),
        role: form.role,
        department: form.department,
        status: form.status,
        joinedAt: form.joinedAt,
        avatar: getInitials(form.name.trim()),
      });
      showToast(`${form.name} updated`, 'success');
    } else {
      const newMember: TeamMember = {
        id: `u-${Date.now()}`,
        name: form.name.trim(),
        email: form.email.trim(),
        avatar: getInitials(form.name.trim()),
        role: form.role,
        department: form.department,
        status: form.status,
        joinedAt: form.joinedAt,
        createdAt: now,
        updatedAt: now,
      };
      addMember(newMember);
      showToast(`${form.name} added to team`, 'success');
    }
    setLoading(false);
    onClose();
  };

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }));
  };

  const inputClass = (hasErr: boolean) =>
    cn(
      'w-full px-3 py-2 rounded-lg text-sm bg-[var(--surface-el)] border text-[var(--txt)]',
      'placeholder:text-[var(--txt-m)] outline-none transition-colors',
      hasErr ? 'border-[var(--danger)]' : 'border-[var(--border)] focus:border-[var(--accent)]'
    );

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm animate-fade-in" onClick={onClose} aria-hidden="true" />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="mf-title">
        <div className="card w-full max-w-lg animate-scale-in shadow-xl max-h-[90vh] overflow-y-auto">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-[var(--border)] sticky top-0 bg-[var(--surface)] z-10">
            <div>
              <h2 id="mf-title" className="text-base font-semibold text-[var(--txt)]">
                {isEdit ? 'Edit Team Member' : 'Add Team Member'}
              </h2>
              <p className="text-xs text-[var(--txt-m)] mt-0.5">
                {isEdit ? 'Update member information' : 'Add a new member to your team'}
              </p>
            </div>
            <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--txt-m)] hover:text-[var(--txt)] hover:bg-[var(--surface-el)] transition-colors" aria-label="Close">
              <X size={16} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {/* Name */}
            <div>
              <label className="block text-xs font-medium text-[var(--txt-2)] mb-1.5" htmlFor="mf-name">
                Full Name <span className="text-[var(--danger)]">*</span>
              </label>
              <input
                id="mf-name"
                type="text"
                value={form.name}
                onChange={(e) => setField('name', e.target.value)}
                placeholder="e.g. Jane Smith"
                className={inputClass(!!errors.name)}
                autoFocus
              />
              {errors.name && <p className="mt-1 text-xs text-[var(--danger)] flex items-center gap-1"><AlertCircle size={11} />{errors.name}</p>}
            </div>

            {/* Email */}
            <div>
              <label className="block text-xs font-medium text-[var(--txt-2)] mb-1.5" htmlFor="mf-email">
                Email <span className="text-[var(--danger)]">*</span>
              </label>
              <input
                id="mf-email"
                type="email"
                value={form.email}
                onChange={(e) => setField('email', e.target.value)}
                placeholder="jane@company.com"
                className={inputClass(!!errors.email)}
              />
              {errors.email && <p className="mt-1 text-xs text-[var(--danger)] flex items-center gap-1"><AlertCircle size={11} />{errors.email}</p>}
            </div>

            {/* Role + Department */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[var(--txt-2)] mb-1.5" htmlFor="mf-role">Role</label>
                <select
                  id="mf-role"
                  value={form.role}
                  onChange={(e) => setField('role', e.target.value as MemberRole)}
                  className="w-full px-3 py-2 rounded-lg text-sm bg-[var(--surface-el)] border border-[var(--border)] text-[var(--txt)] outline-none focus:border-[var(--accent)] transition-colors cursor-pointer"
                >
                  {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--txt-2)] mb-1.5" htmlFor="mf-dept">Department</label>
                <select
                  id="mf-dept"
                  value={form.department}
                  onChange={(e) => setField('department', e.target.value as MemberDepartment)}
                  className="w-full px-3 py-2 rounded-lg text-sm bg-[var(--surface-el)] border border-[var(--border)] text-[var(--txt)] outline-none focus:border-[var(--accent)] transition-colors cursor-pointer"
                >
                  {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
            </div>

            {/* Status + Join Date */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[var(--txt-2)] mb-1.5" htmlFor="mf-status">Status</label>
                <select
                  id="mf-status"
                  value={form.status}
                  onChange={(e) => setField('status', e.target.value as MemberStatus)}
                  className="w-full px-3 py-2 rounded-lg text-sm bg-[var(--surface-el)] border border-[var(--border)] text-[var(--txt)] outline-none focus:border-[var(--accent)] transition-colors cursor-pointer"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--txt-2)] mb-1.5" htmlFor="mf-joined">
                  Joined Date <span className="text-[var(--danger)]">*</span>
                </label>
                <input
                  id="mf-joined"
                  type="date"
                  value={form.joinedAt}
                  onChange={(e) => setField('joinedAt', e.target.value)}
                  className={inputClass(!!errors.joinedAt)}
                />
                {errors.joinedAt && <p className="mt-1 text-xs text-[var(--danger)]">{errors.joinedAt}</p>}
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center gap-3 pt-2">
              <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
              <Button type="submit" variant="primary" className="flex-1" loading={loading}>
                {isEdit ? 'Save Changes' : 'Add Member'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
};
