import { describe, it, expect, beforeEach } from 'vitest';
import { act } from '@testing-library/react';

describe('useDashboardStore — project CRUD', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('addTask updates project tasksTotal and progress', async () => {
    const { useDashboardStore } = await import('@/stores/index');
    act(() => {
      useDashboardStore.setState({ tasks: [], projects: [] });
    });
    const projectId = 'test-proj-1';
    act(() => {
      useDashboardStore.getState().addProject({
        id: projectId,
        name: 'Test Project',
        description: '',
        status: 'active',
        progress: 0,
        startDate: '2026-01-01',
        dueDate: '2026-12-31',
        members: [],
        tasksTotal: 0,
        tasksCompleted: 0,
        color: '#6366f1',
        priority: 'medium',
      });
    });
    act(() => {
      useDashboardStore.getState().addTask({
        id: 'task-1',
        title: 'Task 1',
        description: '',
        status: 'todo',
        priority: 'medium',
        projectId,
        projectName: 'Test Project',
        assignee: { id: 'u1', name: 'Alice', email: 'a@a.com', avatar: '', role: 'dev', department: 'Eng' },
        dueDate: '2026-12-01',
        createdAt: '2026-11-01',
        updatedAt: '2026-11-01',
        tags: [],
      });
    });
    const state = useDashboardStore.getState();
    const proj = state.projects.find(p => p.id === projectId);
    expect(proj?.tasksTotal).toBe(1);
    expect(proj?.tasksCompleted).toBe(0);
    expect(proj?.progress).toBe(0);
  });

  it('updateTask to done status updates project progress to 100%', async () => {
    const { useDashboardStore } = await import('@/stores/index');
    act(() => { useDashboardStore.setState({ tasks: [], projects: [] }); });
    const projectId = 'test-proj-2';
    act(() => {
      useDashboardStore.getState().addProject({
        id: projectId, name: 'P2', description: '', status: 'active',
        progress: 0, startDate: '2026-01-01', dueDate: '2026-12-31',
        members: [], tasksTotal: 0, tasksCompleted: 0, color: '#6366f1', priority: 'low',
      });
      useDashboardStore.getState().addTask({
        id: 'task-a', title: 'T-a', description: '', status: 'todo', priority: 'low',
        projectId, projectName: 'P2',
        assignee: { id: 'u1', name: 'Bob', email: 'b@b.com', avatar: '', role: 'dev', department: 'Eng' },
        dueDate: '2026-12-01', createdAt: '2026-11-01', updatedAt: '2026-11-01', tags: [],
      });
    });
    act(() => { useDashboardStore.getState().updateTask('task-a', { status: 'done' }); });
    const proj = useDashboardStore.getState().projects.find(p => p.id === projectId);
    expect(proj?.progress).toBe(100);
    expect(proj?.tasksCompleted).toBe(1);
  });

  it('deleteProject also removes associated tasks', async () => {
    const { useDashboardStore } = await import('@/stores/index');
    act(() => { useDashboardStore.setState({ tasks: [], projects: [] }); });
    const projectId = 'test-proj-3';
    act(() => {
      useDashboardStore.getState().addProject({
        id: projectId, name: 'P3', description: '', status: 'active',
        progress: 0, startDate: '2026-01-01', dueDate: '2026-12-31',
        members: [], tasksTotal: 0, tasksCompleted: 0, color: '#6366f1', priority: 'high',
      });
      useDashboardStore.getState().addTask({
        id: 'task-b', title: 'T-b', description: '', status: 'todo', priority: 'high',
        projectId, projectName: 'P3',
        assignee: { id: 'u1', name: 'Eve', email: 'e@e.com', avatar: '', role: 'dev', department: 'Eng' },
        dueDate: '2026-12-01', createdAt: '2026-11-01', updatedAt: '2026-11-01', tags: [],
      });
    });
    act(() => { useDashboardStore.getState().deleteProject(projectId); });
    const state = useDashboardStore.getState();
    expect(state.projects.find(p => p.id === projectId)).toBeUndefined();
    expect(state.tasks.find(t => t.projectId === projectId)).toBeUndefined();
  });

  it('deleteTask removes from kanban order', async () => {
    const { useDashboardStore } = await import('@/stores/index');
    act(() => {
      useDashboardStore.setState({
        tasks: [{ id: 'k1', title: 'K1', description: '', status: 'todo', priority: 'low', projectId: 'p1', projectName: 'P', assignee: { id: 'u1', name: 'X', email: 'x@x.com', avatar: '', role: 'dev', department: 'Eng' }, dueDate: '2026-12-01', createdAt: '2026-11-01', updatedAt: '2026-11-01', tags: [] }],
        projects: [{ id: 'p1', name: 'P', description: '', status: 'active', progress: 0, startDate: '2026-01-01', dueDate: '2026-12-31', members: [], tasksTotal: 1, tasksCompleted: 0, color: '#000', priority: 'low' }],
        kanbanOrder: { todo: ['k1'], in_progress: [], review: [], done: [] },
      });
    });
    act(() => { useDashboardStore.getState().deleteTask('k1'); });
    const ko = useDashboardStore.getState().kanbanOrder;
    expect(ko.todo).not.toContain('k1');
  });
});

describe('Task statistics calculations', () => {
  it('counts active, completed and overdue tasks correctly', async () => {
    const { useDashboardStore } = await import('@/stores/index');
    const yesterday = new Date(Date.now() - 86400_000).toISOString().split('T')[0];
    const tomorrow = new Date(Date.now() + 86400_000).toISOString().split('T')[0];
    act(() => {
      useDashboardStore.setState({
        tasks: [
          { id: 't1', title: 'A', description: '', status: 'todo', priority: 'low', projectId: 'p1', projectName: 'P', assignee: { id: 'u1', name: 'X', email: 'x@x.com', avatar: '', role: 'dev', department: 'Eng' }, dueDate: yesterday, createdAt: '2026-01-01', updatedAt: '2026-01-01', tags: [] },
          { id: 't2', title: 'B', description: '', status: 'done', priority: 'low', projectId: 'p1', projectName: 'P', assignee: { id: 'u1', name: 'X', email: 'x@x.com', avatar: '', role: 'dev', department: 'Eng' }, dueDate: tomorrow, createdAt: '2026-01-01', updatedAt: '2026-01-01', tags: [] },
          { id: 't3', title: 'C', description: '', status: 'in_progress', priority: 'high', projectId: 'p1', projectName: 'P', assignee: { id: 'u1', name: 'X', email: 'x@x.com', avatar: '', role: 'dev', department: 'Eng' }, dueDate: tomorrow, createdAt: '2026-01-01', updatedAt: '2026-01-01', tags: [] },
        ],
        projects: [],
      });
    });
    const { tasks } = useDashboardStore.getState();
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const activeTasks = tasks.filter(t => t.status !== 'done').length;
    const completedTasks = tasks.filter(t => t.status === 'done').length;
    const overdueTasks = tasks.filter(t => {
      if (t.status === 'done') return false;
      const due = new Date(t.dueDate); due.setHours(0, 0, 0, 0);
      return due < today;
    }).length;
    expect(activeTasks).toBe(2);
    expect(completedTasks).toBe(1);
    expect(overdueTasks).toBe(1);
  });
});

describe('useTeamStore', () => {
  it('adds and deactivates a member', async () => {
    const { useTeamStore } = await import('@/stores/index');
    act(() => { useTeamStore.setState({ members: [] }); });
    const member = {
      id: 'tm-1', name: 'Test User', email: 'test@test.com', avatar: '', role: 'QA Engineer' as const,
      department: 'Quality Assurance' as const, status: 'active' as const,
      joinedAt: '2026-01-01', createdAt: '2026-01-01', updatedAt: '2026-01-01',
    };
    act(() => { useTeamStore.getState().addMember(member); });
    expect(useTeamStore.getState().members).toHaveLength(1);
    act(() => { useTeamStore.getState().deactivateMember('tm-1'); });
    expect(useTeamStore.getState().members[0].status).toBe('inactive');
    act(() => { useTeamStore.getState().reactivateMember('tm-1'); });
    expect(useTeamStore.getState().members[0].status).toBe('active');
  });
});

describe('useToastStore', () => {
  it('adds and dismisses a toast', async () => {
    const { useToastStore } = await import('@/stores/index');
    act(() => { useToastStore.setState({ toasts: [] }); });
    act(() => { useToastStore.getState().showToast('Hello', 'success'); });
    expect(useToastStore.getState().toasts).toHaveLength(1);
    expect(useToastStore.getState().toasts[0].message).toBe('Hello');
    const id = useToastStore.getState().toasts[0].id;
    act(() => { useToastStore.getState().dismissToast(id); });
    expect(useToastStore.getState().toasts).toHaveLength(0);
  });
});

describe('useThemeStore', () => {
  it('toggles theme between dark and light', async () => {
    const { useThemeStore } = await import('@/stores/index');
    act(() => { useThemeStore.setState({ theme: 'dark' }); });
    act(() => { useThemeStore.getState().toggleTheme(); });
    expect(useThemeStore.getState().theme).toBe('light');
    act(() => { useThemeStore.getState().toggleTheme(); });
    expect(useThemeStore.getState().theme).toBe('dark');
  });
});

describe('useModalStore', () => {
  it('opens and closes all modals', async () => {
    const { useModalStore } = await import('@/stores/index');
    act(() => { useModalStore.getState().openCreateProject(); });
    expect(useModalStore.getState().createProjectOpen).toBe(true);
    act(() => { useModalStore.getState().closeAllModals(); });
    expect(useModalStore.getState().createProjectOpen).toBe(false);
    expect(useModalStore.getState().editProjectId).toBeNull();
  });

  it('opens task creation with preselected project', async () => {
    const { useModalStore } = await import('@/stores/index');
    act(() => { useModalStore.getState().openCreateTask('proj-123'); });
    expect(useModalStore.getState().createTaskOpen).toBe(true);
    expect(useModalStore.getState().createTaskProjectId).toBe('proj-123');
  });
});
