import React, { useState, useEffect } from 'react';
import { X, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useDashboardStore, useToastStore, useTeamStore } from '@/stores';
import type { Task, Priority, TaskStatus } from '@/types';
import { cn } from '@/utils';

interface FormState {
  title: string;
  description: string;
  projectId: string;
  assigneeId: string;
  priority: Priority;
  status: TaskStatus;
  dueDate: string;
}

type FormErrors = Partial<Record<keyof FormState, string>>;

function getDefaultForm(preProjectId?: string | null): FormState {
  return {
    title: '',
    description: '',
    projectId: preProjectId ?? '',
    assigneeId: '',
    priority: 'medium',
    status: 'todo',
    dueDate: '',
  };
}

function taskToForm(t: Task): FormState {
  return {
    title: t.title,
    description: t.description,
    projectId: t.projectId,
    assigneeId: t.assignee.id,
    priority: t.priority,
    status: t.status,
    dueDate: t.dueDate,
  };
}

interface TaskFormProps {
  taskId?: string | null;
  preProjectId?: string | null;
  onClose: () => void;
}

export const TaskForm: React.FC<TaskFormProps> = ({ taskId, preProjectId, onClose }) => {
  const { projects, tasks, addTask, updateTask } = useDashboardStore();
  const { showToast } = useToastStore();
  const { members } = useTeamStore();
  // Only active members can be assigned new tasks
  const activeMembers = members.filter((m) => m.status === 'active');
  const isEdit = taskId != null;
  const existing = isEdit ? tasks.find((t) => t.id === taskId) : undefined;

  const [form, setForm] = useState<FormState>(
    existing ? taskToForm(existing) : getDefaultForm(preProjectId)
  );
  const [errors, setErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (existing) setForm(taskToForm(existing));
  }, [taskId]);

  const validate = (): boolean => {
    const e: FormErrors = {};
    if (!form.title.trim()) e.title = 'Task title is required';
    if (!form.projectId) e.projectId = 'Please select a project';
    if (!form.assigneeId) e.assigneeId = 'Please assign someone';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    await new Promise((r) => setTimeout(r, 400));

    const assignee = members.find((u) => u.id === form.assigneeId)!;
    const project = projects.find((p) => p.id === form.projectId);
    const projectName = project?.name ?? '';
    const now = new Date().toISOString().split('T')[0];

    if (isEdit && existing) {
      updateTask(existing.id, {
        title: form.title.trim(),
        description: form.description.trim(),
        projectId: form.projectId,
        projectName,
        assignee,
        priority: form.priority,
        status: form.status,
        dueDate: form.dueDate,
      });
      showToast(`Task "${form.title}" updated`, 'success');
    } else {
      const newTask: Task = {
        id: `t-${Date.now()}`,
        title: form.title.trim(),
        description: form.description.trim(),
        projectId: form.projectId,
        projectName,
        assignee,
        priority: form.priority,
        status: form.status,
        dueDate: form.dueDate,
        createdAt: now,
        updatedAt: now,
        tags: [],
      };
      addTask(newTask);
      showToast(`Task "${form.title}" created`, 'success');
    }
    setLoading(false);
    onClose();
  };

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm animate-fade-in" onClick={onClose} aria-hidden="true" />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="tf-title">
        <div className="card w-full max-w-lg animate-scale-in shadow-xl max-h-[90vh] overflow-y-auto">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-[var(--border)] sticky top-0 bg-[var(--surface)] z-10">
            <div>
              <h2 id="tf-title" className="text-base font-semibold text-[var(--txt)]">
                {isEdit ? 'Edit Task' : 'Create New Task'}
              </h2>
              <p className="text-xs text-[var(--txt-m)] mt-0.5">
                {isEdit ? 'Update task details' : 'Add a task to your project'}
              </p>
            </div>
            <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--txt-m)] hover:text-[var(--txt)] hover:bg-[var(--surface-el)] transition-colors" aria-label="Close">
              <X size={16} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {/* Title */}
            <div>
              <label className="block text-xs font-medium text-[var(--txt-2)] mb-1.5" htmlFor="tf-title">
                Task Title <span className="text-[var(--danger)]">*</span>
              </label>
              <input
                id="tf-title"
                type="text"
                value={form.title}
                onChange={(e) => setField('title', e.target.value)}
                placeholder="e.g. Implement auth middleware"
                className={cn(
                  'w-full px-3 py-2 rounded-lg text-sm bg-[var(--surface-el)] border text-[var(--txt)]',
                  'placeholder:text-[var(--txt-m)] outline-none transition-colors',
                  errors.title ? 'border-[var(--danger)]' : 'border-[var(--border)] focus:border-[var(--accent)]'
                )}
                autoFocus
              />
              {errors.title && <p className="mt-1 text-xs text-[var(--danger)] flex items-center gap-1"><AlertCircle size={11} />{errors.title}</p>}
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-medium text-[var(--txt-2)] mb-1.5" htmlFor="tf-desc">Description</label>
              <textarea
                id="tf-desc"
                value={form.description}
                onChange={(e) => setField('description', e.target.value)}
                placeholder="What needs to be done?"
                rows={2}
                className="w-full px-3 py-2 rounded-lg text-sm bg-[var(--surface-el)] border border-[var(--border)] text-[var(--txt)] placeholder:text-[var(--txt-m)] outline-none focus:border-[var(--accent)] transition-colors resize-none"
              />
            </div>

            {/* Project */}
            <div>
              <label className="block text-xs font-medium text-[var(--txt-2)] mb-1.5" htmlFor="tf-project">
                Project <span className="text-[var(--danger)]">*</span>
              </label>
              <select
                id="tf-project"
                value={form.projectId}
                onChange={(e) => setField('projectId', e.target.value)}
                className={cn(
                  'w-full px-3 py-2 rounded-lg text-sm bg-[var(--surface-el)] border text-[var(--txt)] outline-none transition-colors cursor-pointer',
                  errors.projectId ? 'border-[var(--danger)]' : 'border-[var(--border)] focus:border-[var(--accent)]'
                )}
              >
                <option value="">Select a project</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
              {errors.projectId && <p className="mt-1 text-xs text-[var(--danger)]">{errors.projectId}</p>}
            </div>

            {/* Assignee */}
            <div>
              <label className="block text-xs font-medium text-[var(--txt-2)] mb-1.5" htmlFor="tf-assignee">
                Assignee <span className="text-[var(--danger)]">*</span>
              </label>
              <select
                id="tf-assignee"
                value={form.assigneeId}
                onChange={(e) => setField('assigneeId', e.target.value)}
                className={cn(
                  'w-full px-3 py-2 rounded-lg text-sm bg-[var(--surface-el)] border text-[var(--txt)] outline-none transition-colors cursor-pointer',
                  errors.assigneeId ? 'border-[var(--danger)]' : 'border-[var(--border)] focus:border-[var(--accent)]'
                )}
              >
                <option value="">Select assignee</option>
                {activeMembers.map((u) => (
                  <option key={u.id} value={u.id}>{u.name} — {u.role}</option>
                ))}
              </select>
              {errors.assigneeId && <p className="mt-1 text-xs text-[var(--danger)]">{errors.assigneeId}</p>}
            </div>

            {/* Priority + Status row */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[var(--txt-2)] mb-1.5" htmlFor="tf-priority">Priority</label>
                <select
                  id="tf-priority"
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
              <div>
                <label className="block text-xs font-medium text-[var(--txt-2)] mb-1.5" htmlFor="tf-status">Status</label>
                <select
                  id="tf-status"
                  value={form.status}
                  onChange={(e) => setField('status', e.target.value as TaskStatus)}
                  className="w-full px-3 py-2 rounded-lg text-sm bg-[var(--surface-el)] border border-[var(--border)] text-[var(--txt)] outline-none focus:border-[var(--accent)] transition-colors cursor-pointer"
                >
                  <option value="todo">To Do</option>
                  <option value="in_progress">In Progress</option>
                  <option value="review">In Review</option>
                  <option value="done">Completed</option>
                </select>
              </div>
            </div>

            {/* Due Date */}
            <div>
              <label className="block text-xs font-medium text-[var(--txt-2)] mb-1.5" htmlFor="tf-due">Due Date</label>
              <input
                id="tf-due"
                type="date"
                value={form.dueDate}
                onChange={(e) => setField('dueDate', e.target.value)}
                className="w-full px-3 py-2 rounded-lg text-sm bg-[var(--surface-el)] border border-[var(--border)] text-[var(--txt)] outline-none focus:border-[var(--accent)] transition-colors cursor-pointer"
              />
            </div>

            {/* Footer */}
            <div className="flex items-center gap-3 pt-2">
              <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
              <Button type="submit" variant="primary" className="flex-1" loading={loading}>
                {isEdit ? 'Save Changes' : 'Create Task'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
};
