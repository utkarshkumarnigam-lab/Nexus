import React, { useState } from 'react';
import { X, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useDashboardStore, useModalStore } from '@/stores';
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
  priority: Priority;
  dueDate: string;
  color: string;
  memberIds: string[];
}

const DEFAULT_FORM: FormState = {
  name: '',
  description: '',
  priority: 'medium',
  dueDate: '',
  color: '#6366f1',
  memberIds: [],
};

export const CreateProjectModal: React.FC = () => {
  const { createProjectOpen, closeCreateProject } = useModalStore();
  const { addProject } = useDashboardStore();
  const [form, setForm] = useState<FormState>(DEFAULT_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [loading, setLoading] = useState(false);

  if (!createProjectOpen) return null;

  const validate = (): boolean => {
    const newErrors: Partial<Record<keyof FormState, string>> = {};
    if (!form.name.trim()) newErrors.name = 'Project name is required';
    if (form.name.length > 60) newErrors.name = 'Name must be under 60 characters';
    if (!form.dueDate) newErrors.dueDate = 'Due date is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    // Simulate async
    await new Promise((r) => setTimeout(r, 600));
    const members = USERS.filter((u) => form.memberIds.includes(u.id));
    const newProject: Project = {
      id: `p-${Date.now()}`,
      name: form.name.trim(),
      description: form.description.trim(),
      status: 'planning' as ProjectStatus,
      progress: 0,
      startDate: new Date().toISOString().split('T')[0],
      dueDate: form.dueDate,
      members,
      tasksTotal: 0,
      tasksCompleted: 0,
      color: form.color,
      priority: form.priority,
    };
    addProject(newProject);
    setLoading(false);
    setForm(DEFAULT_FORM);
    setErrors({});
    closeCreateProject();
  };

  const handleClose = () => {
    setForm(DEFAULT_FORM);
    setErrors({});
    closeCreateProject();
  };

  const toggleMember = (id: string) => {
    setForm((f) => ({
      ...f,
      memberIds: f.memberIds.includes(id)
        ? f.memberIds.filter((m) => m !== id)
        : [...f.memberIds, id],
    }));
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm animate-fade-in"
        onClick={handleClose}
        aria-hidden="true"
      />

      {/* Modal */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
      >
        <div className="card w-full max-w-lg animate-scale-in shadow-xl max-h-[90vh] overflow-y-auto">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-[var(--border)]">
            <div>
              <h2 id="modal-title" className="text-base font-semibold text-[var(--txt)]">
                Create New Project
              </h2>
              <p className="text-xs text-[var(--txt-m)] mt-0.5">
                Set up your project workspace
              </p>
            </div>
            <button
              onClick={handleClose}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--txt-m)] hover:text-[var(--txt)] hover:bg-[var(--surface-el)] transition-colors"
              aria-label="Close modal"
            >
              <X size={16} />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            {/* Project Name */}
            <div>
              <label className="block text-xs font-medium text-[var(--txt-2)] mb-1.5" htmlFor="proj-name">
                Project Name <span className="text-[var(--danger)]">*</span>
              </label>
              <input
                id="proj-name"
                type="text"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Brand Refresh Q1 2027"
                className={cn(
                  'w-full px-3 py-2 rounded-lg text-sm bg-[var(--surface-el)] border text-[var(--txt)]',
                  'placeholder:text-[var(--txt-m)] outline-none transition-colors',
                  errors.name
                    ? 'border-[var(--danger)] focus:border-[var(--danger)]'
                    : 'border-[var(--border)] focus:border-[var(--accent)]'
                )}
                maxLength={60}
                autoFocus
              />
              {errors.name && (
                <p className="mt-1 text-xs text-[var(--danger)] flex items-center gap-1">
                  <AlertCircle size={11} /> {errors.name}
                </p>
              )}
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-medium text-[var(--txt-2)] mb-1.5" htmlFor="proj-desc">
                Description
              </label>
              <textarea
                id="proj-desc"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="What is this project about?"
                rows={3}
                className="w-full px-3 py-2 rounded-lg text-sm bg-[var(--surface-el)] border border-[var(--border)] text-[var(--txt)] placeholder:text-[var(--txt-m)] outline-none focus:border-[var(--accent)] transition-colors resize-none"
              />
            </div>

            {/* Priority & Due Date row */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[var(--txt-2)] mb-1.5" htmlFor="proj-priority">
                  Priority
                </label>
                <select
                  id="proj-priority"
                  value={form.priority}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, priority: e.target.value as Priority }))
                  }
                  className="w-full px-3 py-2 rounded-lg text-sm bg-[var(--surface-el)] border border-[var(--border)] text-[var(--txt)] outline-none focus:border-[var(--accent)] transition-colors cursor-pointer"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--txt-2)] mb-1.5" htmlFor="proj-due">
                  Due Date <span className="text-[var(--danger)]">*</span>
                </label>
                <input
                  id="proj-due"
                  type="date"
                  value={form.dueDate}
                  min={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))}
                  className={cn(
                    'w-full px-3 py-2 rounded-lg text-sm bg-[var(--surface-el)] border text-[var(--txt)]',
                    'outline-none transition-colors cursor-pointer',
                    errors.dueDate
                      ? 'border-[var(--danger)]'
                      : 'border-[var(--border)] focus:border-[var(--accent)]'
                  )}
                />
                {errors.dueDate && (
                  <p className="mt-1 text-xs text-[var(--danger)]">{errors.dueDate}</p>
                )}
              </div>
            </div>

            {/* Color */}
            <div>
              <label className="block text-xs font-medium text-[var(--txt-2)] mb-1.5">
                Project Color
              </label>
              <div className="flex gap-2 flex-wrap">
                {PROJECT_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, color }))}
                    className={cn(
                      'w-7 h-7 rounded-full transition-all duration-150',
                      form.color === color
                        ? 'ring-2 ring-offset-2 ring-offset-[var(--surface)] scale-110'
                        : 'hover:scale-105'
                    )}
                    style={{
                      backgroundColor: color,
                    }}
                    aria-label={`Select color ${color}`}
                  />
                ))}
              </div>
            </div>

            {/* Team Members */}
            <div>
              <label className="block text-xs font-medium text-[var(--txt-2)] mb-1.5">
                Add Team Members
              </label>
              <div className="space-y-1.5">
                {USERS.map((user) => (
                  <label
                    key={user.id}
                    className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-[var(--surface-el)] cursor-pointer transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={form.memberIds.includes(user.id)}
                      onChange={() => toggleMember(user.id)}
                      className="w-4 h-4 rounded accent-[var(--accent)] cursor-pointer"
                    />
                    <div
                      className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-semibold shrink-0"
                      style={{ backgroundColor: user.id === 'u1' ? '#6366f1' : user.id === 'u2' ? '#8b5cf6' : user.id === 'u3' ? '#06b6d4' : user.id === 'u4' ? '#22c55e' : user.id === 'u5' ? '#f59e0b' : '#ef4444' }}
                    >
                      {user.avatar}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-[var(--txt)]">{user.name}</p>
                      <p className="text-xs text-[var(--txt-m)]">{user.role}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center gap-3 pt-2">
              <Button
                type="button"
                variant="secondary"
                className="flex-1"
                onClick={handleClose}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                className="flex-1"
                loading={loading}
              >
                Create Project
              </Button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
};
