# NEXUS API Reference

Base URL (development): `http://localhost:8000`

Authentication: Optional `X-API-Key` header (only required when `NEXUS_API_SECRET` is set in backend `.env`).

---

## GET /api/health

Health check endpoint.

**Response:**
```json
{
  "status": "ok",
  "ai_enabled": true,
  "model": "gemini-2.0-flash"
}
```

| Field | Type | Description |
|---|---|---|
| `status` | string | Always `"ok"` if server is running |
| `ai_enabled` | boolean | `true` if `GEMINI_API_KEY` is configured |
| `model` | string | `"gemini-2.0-flash"` or `"mock"` |

---

## POST /api/chat

Single-turn AI chat. Returns the full response as JSON once complete.

**Request body:**
```json
{
  "messages": [
    { "role": "user", "content": "Which tasks are overdue?" }
  ],
  "context_data": {
    "projects": [ /* Project objects from frontend store */ ],
    "tasks":    [ /* Task objects from frontend store */ ],
    "members":  [ /* TeamMember objects from frontend store */ ]
  }
}
```

**Validation limits:**
- `messages`: 1–50 items
- `message.content`: max 8192 characters
- `message.role`: must be `"user"` or `"assistant"`

**Response:**
```json
{
  "content": "Here are the 3 overdue tasks:\n\n- **API Integration** ...",
  "tool_calls": [
    { "tool": "get_overdue_tasks", "args": {}, "result": { ... } }
  ],
  "mock": false
}
```

| Field | Type | Description |
|---|---|---|
| `content` | string | Markdown-formatted AI response |
| `tool_calls` | array | List of tools called with args and results |
| `mock` | boolean | `true` if running without Gemini API key |

**Error responses:**
- `422` — validation error (bad request body)
- `401` — invalid or missing `X-API-Key` (when auth is configured)
- `500` — Gemini API error

---

## POST /api/chat/stream

Streaming AI chat. Returns a **Server-Sent Events (SSE)** stream.

**Request body:** Same as `/api/chat`.

**SSE event types:**

```
data: {"type": "tool_call", "tool": "get_overdue_tasks"}

data: {"type": "text", "content": "Here are "}

data: {"type": "text", "content": "the 3 overdue"}

data: {"type": "done", "tool_calls": [...], "mock": false}

data: {"type": "error", "message": "Gemini API error: ..."}
```

| Event type | Payload | Meaning |
|---|---|---|
| `tool_call` | `{tool: string}` | AI is calling a data tool |
| `text` | `{content: string}` | A chunk of the response text (4-char chunks) |
| `done` | `{tool_calls, mock}` | Stream complete |
| `error` | `{message: string}` | An error occurred |

---

## AI Tool Definitions

The following tools are available to the Gemini model via function-calling:

### get_projects
Returns all projects with summary fields.

**Parameters:**
| Name | Type | Required | Description |
|---|---|---|---|
| `status` | string | No | Filter: `all`, `active`, `planning`, `paused`, `completed` |

**Returns:** `{ projects: Project[], count: number }`

---

### get_project_details
Returns detailed information for one project including task breakdown.

**Parameters:**
| Name | Type | Required | Description |
|---|---|---|---|
| `project_id` | string | Yes | Project ID (e.g. `"p1"`) or project name |

**Returns:** `{ id, name, description, status, progress, tasksTotal, tasksCompleted, tasksInProgress, tasksOverdue, overdueTaskTitles[] }`

---

### get_tasks
Returns tasks with optional filters, sorted by due date.

**Parameters:**
| Name | Type | Required | Description |
|---|---|---|---|
| `status` | string | No | `all`, `todo`, `in_progress`, `review`, `done` |
| `priority` | string | No | `all`, `low`, `medium`, `high`, `critical` |
| `project_id` | string | No | Project ID or name |
| `limit` | integer | No | Max results (default 20, max 50) |

**Returns:** `{ tasks: Task[], count: number }`

---

### get_overdue_tasks
Returns all tasks past their due date and not completed, sorted by urgency.

**Parameters:**
| Name | Type | Required | Description |
|---|---|---|---|
| `project_id` | string | No | Filter to one project |

**Returns:** `{ overdueTasks: [{id, title, priority, projectName, assignee, dueDate, daysPastDue}], count }`

---

### get_team_members
Returns team members with task count summary.

**Parameters:**
| Name | Type | Required | Description |
|---|---|---|---|
| `status` | string | No | `all`, `active`, `inactive` |

**Returns:** `{ members: [{id, name, role, department, totalTasks, completedTasks, activeTasks}], count }`

---

### get_member_workload
Returns detailed workload analysis for one team member.

**Parameters:**
| Name | Type | Required | Description |
|---|---|---|---|
| `member_id` | string | Yes | Member ID (e.g. `"u1"`) or full name |

**Returns:** `{ member, role, department, totalTasks, completedTasks, activeTasks, overdueTasks, completionRate, workloadLevel, activeTitles[], overdueTitles[] }`

---

### get_project_progress
Returns progress summary for all projects, with at-risk indicators.

**Returns:** `{ projects: [{name, status, progress, dueDate, daysRemaining, overdueTasks, atRisk}] }`

At-risk logic: `daysRemaining < 14 AND progress < 70%` OR `overdueTasks > 0`.

---

### get_task_statistics
Returns aggregate task statistics.

**Returns:**
```json
{
  "total": 42,
  "byStatus": { "todo": 10, "in_progress": 8, "review": 4, "done": 20 },
  "byPriority": { "low": 5, "medium": 15, "high": 12, "critical": 10 },
  "overdue": 3,
  "completionRate": 48,
  "criticalAndOverdue": 2
}
```

---

### get_recent_activity
Returns recently updated tasks sorted by `updatedAt` descending.

**Parameters:**
| Name | Type | Required | Description |
|---|---|---|---|
| `limit` | integer | No | Number of items (default 8, max 20) |

**Returns:** `{ recentActivity: [{type, task, status, assignee, updatedAt, projectName}], count }`
