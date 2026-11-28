# NEXUS Data Schema

## Storage Architecture

Nexus currently uses **browser localStorage** via Zustand `persist` middleware. There is no external database. This section documents the data schema so a future PostgreSQL migration is straightforward.

---

## localStorage Keys

| Key | Store | Contents |
|---|---|---|
| `nexus-data` | `useDashboardStore` | Projects, Tasks, Activities, Kanban column order |
| `nexus-team` | `useTeamStore` | Team members |
| `nexus-ai` | `useAIStore` | AI chat conversations |
| `nexus-theme` | `useThemeStore` | `"dark"` or `"light"` |
| `nexus-sidebar` | Sidebar component | `collapsed: boolean` |

---

## Entity Schemas

### Project

```typescript
interface Project {
  id: string;             // "p1", "p2", ...
  name: string;
  description: string;
  status: 'planning' | 'active' | 'paused' | 'completed';
  progress: number;       // 0–100, calculated from task completion
  startDate: string;      // ISO date "YYYY-MM-DD"
  dueDate: string;        // ISO date "YYYY-MM-DD"
  members: User[];        // Embedded user references
  tasksTotal: number;     // Derived counter
  tasksCompleted: number; // Derived counter
  color: string;          // CSS hex color for UI accent
  priority: 'low' | 'medium' | 'high' | 'critical';
}
```

### Task

```typescript
interface Task {
  id: string;             // "task-1", "task-2", ...
  title: string;
  description: string;
  status: 'todo' | 'in_progress' | 'review' | 'done';
  priority: 'low' | 'medium' | 'high' | 'critical';
  projectId: string;      // Foreign key → Project.id
  projectName: string;    // Denormalized for display
  assignee: User;         // Embedded user reference
  dueDate: string;        // ISO date "YYYY-MM-DD"
  createdAt: string;      // ISO datetime
  updatedAt: string;      // ISO datetime
  tags: string[];         // Free-form labels
}
```

### TeamMember

```typescript
interface TeamMember {
  id: string;             // "u1", "u2", ...
  name: string;
  email: string;
  avatar: string;         // Initials string or URL
  role: MemberRole;
  department: MemberDepartment;
  status: 'active' | 'inactive';
  joinedAt: string;       // ISO date
  createdAt: string;      // ISO datetime
  updatedAt: string;      // ISO datetime
}
```

### User (embedded)

```typescript
interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  role: string;
  department: string;
}
```

### ActivityItem

```typescript
interface ActivityItem {
  id: string;
  type: ActivityType;    // 'task_created' | 'task_completed' | ...
  user: User;
  description: string;
  timestamp: string;     // ISO datetime
  projectId?: string;
  taskId?: string;
  metadata?: Record<string, string>;
}
```

---

## Relationships

```
Project 1 ──────────── * Task
Project * ──────────── * User (members array)
Task    * ──────────── 1 User (assignee)
Task    * ──────────── * string (tags)
```

---

## Computed / Derived Fields

These are recalculated in Zustand store actions — not stored independently:

| Field | Derivation rule |
|---|---|
| `Project.progress` | `(tasksCompleted / tasksTotal) * 100` — updated on every `addTask`, `updateTask`, `deleteTask` |
| `Project.tasksTotal` | Count of tasks where `task.projectId === project.id` |
| `Project.tasksCompleted` | Count of tasks where `task.status === 'done'` and `task.projectId === project.id` |
| Dashboard stat cards | Computed from full task/project arrays at render time |

---

## Kanban State

Kanban column order is stored separately to allow reordering within columns without touching task records:

```typescript
// Stored in useDashboardStore
kanbanOrder: {
  todo: string[];        // Array of task IDs in display order
  in_progress: string[];
  review: string[];
  done: string[];
}
```

On drag-end, both `task.status` and the relevant `kanbanOrder` arrays are updated atomically.

---

## Future PostgreSQL Schema

For a production migration, the recommended schema would be:

```sql
-- projects
CREATE TABLE projects (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  description TEXT,
  status      TEXT CHECK (status IN ('planning','active','paused','completed')),
  priority    TEXT CHECK (priority IN ('low','medium','high','critical')),
  color       TEXT,
  start_date  DATE,
  due_date    DATE,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- users
CREATE TABLE users (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL,
  email      TEXT UNIQUE NOT NULL,
  avatar     TEXT,
  role       TEXT,
  department TEXT,
  status     TEXT CHECK (status IN ('active','inactive')),
  joined_at  DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- tasks
CREATE TABLE tasks (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title       TEXT NOT NULL,
  description TEXT,
  status      TEXT CHECK (status IN ('todo','in_progress','review','done')),
  priority    TEXT CHECK (priority IN ('low','medium','high','critical')),
  project_id  UUID REFERENCES projects(id) ON DELETE CASCADE,
  assignee_id UUID REFERENCES users(id) ON DELETE SET NULL,
  due_date    DATE,
  tags        TEXT[] DEFAULT '{}',
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- project_members (many-to-many)
CREATE TABLE project_members (
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  user_id    UUID REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (project_id, user_id)
);
```
