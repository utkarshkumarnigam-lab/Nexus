import React, { useState, useEffect } from 'react';
import { X, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { useDashboardStore, useToastStore } from '@/stores';
import { USERS } from '@/data';
import type { Project, Priority, ProjectStatus } from '@/types';
import { cn } from '@/utils';

const PROJECT_COLORS = [
  '#6366f1', '#8b5cf6', '#06b6d4', '#f59e0b',
  '#22c55e', '#ef4444', '#ec4899', '#14b8a6',
];

interface FormState {
  name: string;
  description: string;
  status: ProjectStatus;
  priority: Priority;
  startDate: string;
  dueDate: string;
  color: string;
  memberIds: string[];
}

type FormErrors = Partial<Record<keyof FormState, string>>;

function getDefaultForm(): FormState {
  return {
    name: '',
    description: '',
    status: 'planning',
    priority: 'medium',
    startDate: new Date().toISOString().split('T')[0],
    dueDate: '',
    color: '#6366f1',
    memberIds: [],
  };
}

function projectToForm(p: Project): FormState {
  return {
    name: p.name,
    description: p.description,
    status: p.status,
    priority: p.priority,
    startDate: p.startDate,
    dueDate: p.dueDate,
    color: p.color,
    memberIds: p.members.map((m) => m.id),
  };
}

interface ProjectFormProps {
  projectId?: string | null;  // null = create mode, string = edit mode
  onClose: () => void;
}

export const ProjectForm: React.FC<ProjectFormProps> = ({ projectId, onClose }) => {
  const { projects, addProject, updateProject } = useDashboardStore();
  const { showToast } = useToastStore();
  const isEdit = projectId != null;
  const existing = isEdit ? projects.find((p) => p.id === projectId) : undefined;

  const [form, setForm] = useState<FormState>(existing ? projectToForm(existing) : getDefaultForm());
  const [errors, setErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (existing) setForm(projectToForm(existing));
  }, [projectId]);

  const validate = (): boolean => {
    const e: FormErrors = {};
    if (!form.name.trim()) e.name = 'Project name is required';
    if (form.name.length > 60) e.name = 'Name must be under 60 characters';
    if (!form.dueDate) e.dueDate = 'Due date is required';
    if (form.startDate && form.dueDate && form.dueDate < form.startDate)
      e.dueDate = 'Due date must be after start date';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    await new Promise((r) => setTimeout(r, 400));

    const members = USERS.filter((u) => form.memberIds.includes(u.id));

    if (isEdit && existing) {
      updateProject(existing.id, {
        name: form.name.trim(),
        description: form.description.trim(),
        status: form.status,
        priority: form.priority,
        startDate: form.startDate,
        dueDate: form.dueDate,
        color: form.color,
        members,
      });
      showToast(`"${form.name}" updated successfully`, 'success');
    } else {
      const newProject: Project = {
        id: `p-${Date.now()}`,
        name: form.name.trim(),
        description: form.description.trim(),
        status: form.status,
        priority: form.priority,
        startDate: form.startDate,
        dueDate: form.dueDate,
        members,
        tasksTotal: 0,
        tasksCompleted: 0,
        progress: 0,
        color: form.color,
      };
      addProject(newProject);
      showToast(`"${form.name}" created successfully`, 'success');
    }
    setLoading(false);
    onClose();
  };

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const toggleMember = (id: string) =>
    setField('memberIds', form.memberIds.includes(id)
      ? form.memberIds.filter((m) => m !== id)
      : [...form.memberIds, id]);

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm animate-fade-in" onClick={onClose} aria-hidden="true" />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="pf-title">
        <div className="card w-full max-w-lg animate-scale-in shadow-xl max-h-[90vh] overflow-y-auto">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-[var(--border)] sticky top-0 bg-[var(--surface)] z-10">
            <div>
              <h2 id="pf-title" className="text-base font-semibold text-[var(--txt)]">
                {isEdit ? 'Edit Project' : 'Create New Project'}
              </h2>
              <p className="text-xs text-[var(--txt-m)] mt-0.5">
                {isEdit ? 'Update project details' : 'Set up your project workspace'}
              </p>
            </div>
            <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--txt-m)] hover:text-[var(--txt)] hover:bg-[var(--surface-el)] transition-colors" aria-label="Close">
              <X size={16} />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            {/* Name */}
            <div>
              <label className="block text-xs font-medium text-[var(--txt-2)] mb-1.5" htmlFor="pf-name">
                Project Name <span className="text-[var(--danger)]">*</span>
              </label>
              <input
                id="pf-name"
                type="text"
                value={form.name}
                onChange={(e) => setField('name', e.target.value)}
                placeholder="e.g. Brand Refresh Q1 2027"
                className={cn(
                  'w-full px-3 py-2 rounded-lg text-sm bg-[var(--surface-el)] border text-[var(--txt)]',
                  'placeholder:text-[var(--txt-m)] outline-none transition-colors',
                  errors.name ? 'border-[var(--danger)]' : 'border-[var(--border)] focus:border-[var(--accent)]'
                )}
                maxLength={60}
                autoFocus
              />
              {errors.name && <p className="mt-1 text-xs text-[var(--danger)] flex items-center gap-1"><AlertCircle size={11} />{errors.name}</p>}
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-medium text-[var(--txt-2)] mb-1.5" htmlFor="pf-desc">Description</label>
              <textarea
                id="pf-desc"
                value={form.description}
                onChange={(e) => setField('description', e.target.value)}
                placeholder="What is this project about?"
                rows={3}
                className="w-full px-3 py-2 rounded-lg text-sm bg-[var(--surface-el)] border border-[var(--border)] text-[var(--txt)] placeholder:text-[var(--txt-m)] outline-none focus:border-[var(--accent)] transition-colors resize-none"
              />
            </div>

            {/* Status + Priority row */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[var(--txt-2)] mb-1.5" htmlFor="pf-status">Status</label>
                <select
                  id="pf-status"
                  value={form.status}
                  onChange={(e) => setField('status', e.target.value as ProjectStatus)}
                  className="w-full px-3 py-2 rounded-lg text-sm bg-[var(--surface-el)] border border-[var(--border)] text-[var(--txt)] outline-none focus:border-[var(--accent)] transition-colors cursor-pointer"
                >
                  <option value="planning">Planning</option>
                  <option value="active">Active</option>
                  <option value="paused">On Hold</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--txt-2)] mb-1.5" htmlFor="pf-priority">Priority</label>
                <select
                  id="pf-priority"
                  value={form.priority}
                  onChange={(e) => setField('priority', e.target.value as Priority)}
                  className="w-full px-3 py-2 rounded-lg text-sm bg-[var(--surface-el)] border border-[var(--border)] text-[var(--txt)] outline-none focus:border-[var(--accent)] transition-colors cursor-pointer"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
            </div>

            {/* Dates row */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[var(--txt-2)] mb-1.5" htmlFor="pf-start">Start Date</label>
                <input
                  id="pf-start"
                  type="date"
                  value={form.startDate}
                  onChange={(e) => setField('startDate', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-sm bg-[var(--surface-el)] border border-[var(--border)] text-[var(--txt)] outline-none focus:border-[var(--accent)] transition-colors cursor-pointer"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--txt-2)] mb-1.5" htmlFor="pf-due">
                  Due Date <span className="text-[var(--danger)]">*</span>
                </label>
                <input
                  id="pf-due"
                  type="date"
                  value={form.dueDate}
                  onChange={(e) => setField('dueDate', e.target.value)}
                  className={cn(
                    'w-full px-3 py-2 rounded-lg text-sm bg-[var(--surface-el)] border text-[var(--txt)]',
                    'outline-none transition-colors cursor-pointer',
                    errors.dueDate ? 'border-[var(--danger)]' : 'border-[var(--border)] focus:border-[var(--accent)]'
                  )}
                />
                {errors.dueDate && <p className="mt-1 text-xs text-[var(--danger)]">{errors.dueDate}</p>}
              </div>
            </div>

            {/* Color */}
            <div>
              <label className="block text-xs font-medium text-[var(--txt-2)] mb-1.5">Project Color</label>
              <div className="flex gap-2 flex-wrap">
                {PROJECT_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setField('color', color)}
                    className={cn('w-7 h-7 rounded-full transition-all duration-150', form.color === color ? 'ring-2 ring-offset-2 ring-offset-[var(--surface)] scale-110' : 'hover:scale-105')}
                    style={{ backgroundColor: color, outlineColor: color }}
                    aria-label={`Color ${color}`}
                    aria-pressed={form.color === color}
                  />
                ))}
              </div>
            </div>

            {/* Team Members */}
            <div>
              <label className="block text-xs font-medium text-[var(--txt-2)] mb-1.5">Team Members</label>
              <div className="space-y-1 max-h-44 overflow-y-auto rounded-lg border border-[var(--border)] p-1">
                {USERS.map((user) => (
                  <label key={user.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-[var(--surface-el)] cursor-pointer transition-colors">
                    <input
                      type="checkbox"
                      checked={form.memberIds.includes(user.id)}
                      onChange={() => toggleMember(user.id)}
                      className="w-4 h-4 rounded accent-[var(--accent)] cursor-pointer"
                    />
                    <Avatar name={user.name} size="xs" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-[var(--txt)]">{user.name}</p>
                      <p className="text-[10px] text-[var(--txt-m)]">{user.role}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center gap-3 pt-2">
              <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
              <Button type="submit" variant="primary" className="flex-1" loading={loading}>
                {isEdit ? 'Save Changes' : 'Create Project'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
};
