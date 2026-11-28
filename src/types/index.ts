// ─── Core Types ───────────────────────────────────────────────────────────────

export type MemberStatus = 'active' | 'inactive';

export type MemberRole =
  | 'Project Manager'
  | 'Frontend Developer'
  | 'Backend Developer'
  | 'UI/UX Designer'
  | 'QA Engineer'
  | 'Product Manager'
  | 'Full-Stack Engineer'
  | 'DevOps Engineer'
  | 'Senior Engineer'
  | 'UX Designer';

export type MemberDepartment =
  | 'Engineering'
  | 'Design'
  | 'Product'
  | 'Quality Assurance'
  | 'Quality'
  | 'Infrastructure';

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  avatar: string;
  role: MemberRole;
  department: MemberDepartment;
  status: MemberStatus;
  joinedAt: string;
  createdAt: string;
  updatedAt: string;
}

export type Priority = 'low' | 'medium' | 'high' | 'critical';
export type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done';
export type ProjectStatus = 'planning' | 'active' | 'paused' | 'completed';
export type ActivityType =
  | 'task_created'
  | 'task_completed'
  | 'task_updated'
  | 'comment_added'
  | 'member_joined'
  | 'project_created'
  | 'file_uploaded'
  | 'deadline_updated';

export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  role: string;
  department: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  status: ProjectStatus;
  progress: number;
  startDate: string;
  dueDate: string;
  members: User[];
  tasksTotal: number;
  tasksCompleted: number;
  color: string;
  priority: Priority;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  projectId: string;
  projectName: string;
  assignee: User;
  dueDate: string;
  createdAt: string;
  updatedAt: string;
  tags: string[];
}

export interface ActivityItem {
  id: string;
  type: ActivityType;
  user: User;
  description: string;
  timestamp: string;
  projectId?: string;
  taskId?: string;
  metadata?: Record<string, string>;
}

export interface StatCard {
  id: string;
  label: string;
  value: number;
  change: number;
  changeLabel: string;
  trend: 'up' | 'down' | 'neutral';
  icon: string;
  color: 'accent' | 'success' | 'warning' | 'danger';
}

export interface ChartDataPoint {
  date: string;
  completed: number;
  created: number;
  pending: number;
}

export interface ProjectProgress {
  name: string;
  progress: number;
  color: string;
}

export type DateRange = '7d' | '14d' | '30d' | '90d';

export interface NavItem {
  id: string;
  label: string;
  icon: string;
  path: string;
  badge?: number;
}

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  read: boolean;
  type: 'info' | 'warning' | 'success' | 'error';
}

// ─── Kanban Types ─────────────────────────────────────────────────────────────

export interface KanbanColumn {
  id: TaskStatus;
  title: string;
  color: string;
}

export interface KanbanFilters {
  search: string;
  projectId: string | 'all';
  priority: Priority | 'all';
  assigneeId: string | 'all';
  overdueOnly: boolean;
}
