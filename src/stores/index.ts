import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Project, Task, NotificationItem, DateRange, Priority, TaskStatus, ProjectStatus, TeamMember } from '@/types';
import { PROJECTS, TASKS, CURRENT_USER, TEAM_MEMBERS } from '@/data';
import type { User } from '@/types';
import { arrayMove } from '@dnd-kit/sortable';

// ─── Theme Store ──────────────────────────────────────────────────────────────

interface ThemeState {
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  setTheme: (theme: 'dark' | 'light') => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      theme: 'dark',
      toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
      setTheme: (theme) => set({ theme }),
    }),
    { name: 'nexus-theme' }
  )
);

// ─── Sidebar Store ────────────────────────────────────────────────────────────

interface SidebarState {
  collapsed: boolean;
  mobileOpen: boolean;
  toggleCollapsed: () => void;
  setCollapsed: (collapsed: boolean) => void;
  toggleMobile: () => void;
  setMobileOpen: (open: boolean) => void;
}

export const useSidebarStore = create<SidebarState>()(
  persist(
    (set) => ({
      collapsed: false,
      mobileOpen: false,
      toggleCollapsed: () => set((s) => ({ collapsed: !s.collapsed })),
      setCollapsed: (collapsed) => set({ collapsed }),
      toggleMobile: () => set((s) => ({ mobileOpen: !s.mobileOpen })),
      setMobileOpen: (open) => set({ mobileOpen: open }),
    }),
    { name: 'nexus-sidebar', partialize: (s) => ({ collapsed: s.collapsed }) }
  )
);

// ─── Toast Store ──────────────────────────────────────────────────────────────

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface Toast {
  id: string;
  message: string;
  variant: ToastVariant;
}

interface ToastState {
  toasts: Toast[];
  showToast: (message: string, variant?: ToastVariant) => void;
  dismissToast: (id: string) => void;
}

export const useToastStore = create<ToastState>()((set) => ({
  toasts: [],
  showToast: (message, variant = 'info') => {
    const id = `toast-${Date.now()}-${Math.random()}`;
    set((s) => ({ toasts: [...s.toasts, { id, message, variant }] }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 4000);
  },
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

// ─── Task Filters ─────────────────────────────────────────────────────────────

export interface TaskFilters {
  status: TaskStatus | 'all';
  priority: Priority | 'all';
  projectId: string | 'all';
  assigneeId: string | 'all';
}

export interface ProjectFilters {
  status: ProjectStatus | 'all';
}

export type TaskSortKey = 'dueDate' | 'priority' | 'createdAt' | 'title';

// ─── Project helper: recalculate progress from tasks ─────────────────────────

function recalcProgress(tasks: Task[], projectId: string): { tasksTotal: number; tasksCompleted: number; progress: number } {
  const projectTasks = tasks.filter((t) => t.projectId === projectId);
  const total = projectTasks.length;
  const completed = projectTasks.filter((t) => t.status === 'done').length;
  const progress = total === 0 ? 0 : Math.round((completed / total) * 100);
  return { tasksTotal: total, tasksCompleted: completed, progress };
}

// ─── Main Data Store ──────────────────────────────────────────────────────────

interface DataState {
  projects: Project[];
  tasks: Task[];

  // Dashboard search
  searchQuery: string;
  dateRange: DateRange;
  setSearchQuery: (q: string) => void;
  setDateRange: (range: DateRange) => void;

  // Projects page filters
  projectSearchQuery: string;
  projectFilters: ProjectFilters;
  projectSortKey: 'dueDate' | 'name' | 'progress' | 'priority';
  setProjectSearchQuery: (q: string) => void;
  setProjectFilters: (f: Partial<ProjectFilters>) => void;
  setProjectSortKey: (k: DataState['projectSortKey']) => void;

  // Tasks page filters
  taskSearchQuery: string;
  taskFilters: TaskFilters;
  taskSortKey: TaskSortKey;
  taskSortOrder: 'asc' | 'desc';
  setTaskSearchQuery: (q: string) => void;
  setTaskFilters: (f: Partial<TaskFilters>) => void;
  setTaskSortKey: (k: TaskSortKey) => void;
  setTaskSortOrder: (o: 'asc' | 'desc') => void;

  // Kanban column ordering
  kanbanOrder: Record<TaskStatus, string[]>;
  setKanbanOrder: (status: TaskStatus, ids: string[]) => void;
  reorderKanban: (status: TaskStatus, oldIndex: number, newIndex: number) => void;

  // CRUD — Projects
  addProject: (project: Project) => void;
  updateProject: (id: string, updates: Partial<Project>) => void;
  deleteProject: (id: string) => void;

  // CRUD — Tasks
  addTask: (task: Task) => void;
  updateTask: (id: string, updates: Partial<Task>) => void;
  deleteTask: (id: string) => void;
}

export const useDashboardStore = create<DataState>()(
  persist(
    (set) => ({
      projects: PROJECTS,
      tasks: TASKS,

      searchQuery: '',
      dateRange: '7d',
      setSearchQuery: (q) => set({ searchQuery: q }),
      setDateRange: (range) => set({ dateRange: range }),

      projectSearchQuery: '',
      projectFilters: { status: 'all' },
      projectSortKey: 'dueDate',
      setProjectSearchQuery: (q) => set({ projectSearchQuery: q }),
      setProjectFilters: (f) => set((s) => ({ projectFilters: { ...s.projectFilters, ...f } })),
      setProjectSortKey: (k) => set({ projectSortKey: k }),

      taskSearchQuery: '',
      taskFilters: { status: 'all', priority: 'all', projectId: 'all', assigneeId: 'all' },
      taskSortKey: 'dueDate',
      taskSortOrder: 'asc',
      setTaskSearchQuery: (q) => set({ taskSearchQuery: q }),
      setTaskFilters: (f) => set((s) => ({ taskFilters: { ...s.taskFilters, ...f } })),
      setTaskSortKey: (k) => set({ taskSortKey: k }),
      setTaskSortOrder: (o) => set({ taskSortOrder: o }),

      kanbanOrder: { todo: [], in_progress: [], review: [], done: [] },
      setKanbanOrder: (status, ids) =>
        set((s) => ({ kanbanOrder: { ...s.kanbanOrder, [status]: ids } })),
      reorderKanban: (status, oldIndex, newIndex) =>
        set((s) => ({
          kanbanOrder: {
            ...s.kanbanOrder,
            [status]: arrayMove(s.kanbanOrder[status], oldIndex, newIndex),
          },
        })),

      addProject: (project) =>
        set((s) => ({ projects: [project, ...s.projects] })),

      updateProject: (id, updates) =>
        set((s) => ({
          projects: s.projects.map((p) => (p.id === id ? { ...p, ...updates } : p)),
        })),

      deleteProject: (id) =>
        set((s) => ({
          projects: s.projects.filter((p) => p.id !== id),
          tasks: s.tasks.filter((t) => t.projectId !== id),
        })),

      addTask: (task) => {
        set((s) => {
          const tasks = [task, ...s.tasks];
          const stats = recalcProgress(tasks, task.projectId);
          const projects = s.projects.map((p) =>
            p.id === task.projectId ? { ...p, ...stats } : p
          );
          // Prepend to kanban order for that status
          const kanbanOrder = {
            ...s.kanbanOrder,
            [task.status]: [task.id, ...s.kanbanOrder[task.status]],
          };
          return { tasks, projects, kanbanOrder };
        });
      },

      updateTask: (id, updates) => {
        set((s) => {
          const oldTask = s.tasks.find((t) => t.id === id);
          const tasks = s.tasks.map((t) =>
            t.id === id ? { ...t, ...updates, updatedAt: new Date().toISOString().split('T')[0] } : t
          );
          const updatedTask = tasks.find((t) => t.id === id);
          if (!updatedTask) return { tasks };
          const stats = recalcProgress(tasks, updatedTask.projectId);
          let projects = s.projects.map((p) =>
            p.id === updatedTask.projectId ? { ...p, ...stats } : p
          );
          // If projectId changed, also recalc old project
          if (oldTask && updates.projectId && updates.projectId !== oldTask.projectId) {
            const oldStats = recalcProgress(tasks, oldTask.projectId);
            projects = projects.map((p) => (p.id === oldTask.projectId ? { ...p, ...oldStats } : p));
          }
          // If status changed, move task between kanban columns
          let kanbanOrder = s.kanbanOrder;
          if (oldTask && updates.status && updates.status !== oldTask.status) {
            const fromCol = oldTask.status;
            const toCol = updates.status;
            const fromIds = kanbanOrder[fromCol].filter((i) => i !== id);
            const toIds = kanbanOrder[toCol].includes(id) ? kanbanOrder[toCol] : [id, ...kanbanOrder[toCol]];
            kanbanOrder = { ...kanbanOrder, [fromCol]: fromIds, [toCol]: toIds };
          }
          return { tasks, projects, kanbanOrder };
        });
      },

      deleteTask: (id) => {
        set((s) => {
          const task = s.tasks.find((t) => t.id === id);
          const tasks = s.tasks.filter((t) => t.id !== id);
          if (!task) return { tasks };
          const stats = recalcProgress(tasks, task.projectId);
          const projects = s.projects.map((p) =>
            p.id === task.projectId ? { ...p, ...stats } : p
          );
          // Remove from kanban order
          const kanbanOrder = { ...s.kanbanOrder };
          (Object.keys(kanbanOrder) as TaskStatus[]).forEach((col) => {
            kanbanOrder[col] = kanbanOrder[col].filter((i) => i !== id);
          });
          return { tasks, projects, kanbanOrder };
        });
      },
    }),
    {
      name: 'nexus-data',
      partialize: (s) => ({ projects: s.projects, tasks: s.tasks, kanbanOrder: s.kanbanOrder }),
    }
  )
);

// ─── Dashboard computed stats ─────────────────────────────────────────────────

export function useDashboardStats() {
  const { projects, tasks } = useDashboardStore();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const totalProjects = projects.length;
  const activeTasks = tasks.filter((t) => t.status !== 'done').length;
  const completedTasks = tasks.filter((t) => t.status === 'done').length;
  const overdueTasks = tasks.filter((t) => {
    if (t.status === 'done') return false;
    const due = new Date(t.dueDate);
    due.setHours(0, 0, 0, 0);
    return due < today;
  }).length;

  return { totalProjects, activeTasks, completedTasks, overdueTasks };
}

// ─── Notification Store ───────────────────────────────────────────────────────

interface NotificationState {
  notifications: NotificationItem[];
  unreadCount: number;
  markAllRead: () => void;
  markRead: (id: string) => void;
}

const SAMPLE_NOTIFICATIONS: NotificationItem[] = [
  { id: 'n1', title: 'Task overdue', description: '"Load testing API gateway" was due yesterday', timestamp: '2026-11-21T18:00:00+05:30', read: false, type: 'warning' },
  { id: 'n2', title: 'New comment', description: 'Sarah Kim commented on your task', timestamp: '2026-11-21T16:30:00+05:30', read: false, type: 'info' },
  { id: 'n3', title: 'Project milestone', description: 'API Gateway Migration is 85% complete!', timestamp: '2026-11-21T14:00:00+05:30', read: false, type: 'success' },
  { id: 'n4', title: 'Deadline approaching', description: '"Migrate user service" is due in 2 days', timestamp: '2026-11-20T10:00:00+05:30', read: true, type: 'warning' },
];

export const useNotificationStore = create<NotificationState>()((set) => ({
  notifications: SAMPLE_NOTIFICATIONS,
  unreadCount: SAMPLE_NOTIFICATIONS.filter((n) => !n.read).length,
  markAllRead: () => set((s) => ({ notifications: s.notifications.map((n) => ({ ...n, read: true })), unreadCount: 0 })),
  markRead: (id) => set((s) => {
    const notifications = s.notifications.map((n) => n.id === id ? { ...n, read: true } : n);
    return { notifications, unreadCount: notifications.filter((n) => !n.read).length };
  }),
}));

// ─── User Store ───────────────────────────────────────────────────────────────

interface UserState {
  currentUser: User;
}

export const useUserStore = create<UserState>()(() => ({ currentUser: CURRENT_USER }));

// ─── Team Store ───────────────────────────────────────────────────────────────

interface TeamState {
  members: TeamMember[];
  addMember: (member: TeamMember) => void;
  updateMember: (id: string, updates: Partial<TeamMember>) => void;
  deactivateMember: (id: string) => void;
  reactivateMember: (id: string) => void;
  deleteMember: (id: string) => void;
}

export const useTeamStore = create<TeamState>()(
  persist(
    (set) => ({
      members: TEAM_MEMBERS,
      addMember: (member) => set((s) => ({ members: [...s.members, member] })),
      updateMember: (id, updates) =>
        set((s) => ({
          members: s.members.map((m) =>
            m.id === id ? { ...m, ...updates, updatedAt: new Date().toISOString().split('T')[0] } : m
          ),
        })),
      deactivateMember: (id) =>
        set((s) => ({
          members: s.members.map((m) =>
            m.id === id ? { ...m, status: 'inactive', updatedAt: new Date().toISOString().split('T')[0] } : m
          ),
        })),
      reactivateMember: (id) =>
        set((s) => ({
          members: s.members.map((m) =>
            m.id === id ? { ...m, status: 'active', updatedAt: new Date().toISOString().split('T')[0] } : m
          ),
        })),
      deleteMember: (id) => set((s) => ({ members: s.members.filter((m) => m.id !== id) })),
    }),
    { name: 'nexus-team', partialize: (s) => ({ members: s.members }) }
  )
);

// ─── Modal Store ──────────────────────────────────────────────────────────────

interface ModalState {
  // Create Project (compat with OverviewPage)
  createProjectOpen: boolean;
  openCreateProject: () => void;
  closeCreateProject: () => void;

  // Edit Project
  editProjectId: string | null;
  openEditProject: (id: string) => void;

  // Delete confirmation
  deleteConfirmId: string | null;
  deleteConfirmType: 'project' | 'task' | null;
  openDeleteConfirm: (id: string, type: 'project' | 'task') => void;

  // Create / Edit Task
  createTaskOpen: boolean;
  createTaskProjectId: string | null;  // pre-select project when opening from detail page
  editTaskId: string | null;
  openCreateTask: (projectId?: string) => void;
  openEditTask: (id: string) => void;

  // Close all
  closeAllModals: () => void;
}

export const useModalStore = create<ModalState>()((set) => ({
  createProjectOpen: false,
  openCreateProject: () => set({ createProjectOpen: true, editProjectId: null }),
  closeCreateProject: () => set({ createProjectOpen: false }),

  editProjectId: null,
  openEditProject: (id) => set({ editProjectId: id, createProjectOpen: false }),

  deleteConfirmId: null,
  deleteConfirmType: null,
  openDeleteConfirm: (id, type) => set({ deleteConfirmId: id, deleteConfirmType: type }),

  createTaskOpen: false,
  createTaskProjectId: null,
  editTaskId: null,
  openCreateTask: (projectId) => set({ createTaskOpen: true, editTaskId: null, createTaskProjectId: projectId ?? null }),
  openEditTask: (id) => set({ editTaskId: id, createTaskOpen: false, createTaskProjectId: null }),

  closeAllModals: () => set({
    createProjectOpen: false,
    editProjectId: null,
    deleteConfirmId: null,
    deleteConfirmType: null,
    createTaskOpen: false,
    editTaskId: null,
    createTaskProjectId: null,
  }),
}));
