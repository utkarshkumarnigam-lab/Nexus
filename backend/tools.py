"""
Nexus AI Backend — Tool Execution Layer

Each tool receives:
  args: dict of validated arguments
  ctx:  dict with { projects, tasks, members } from the frontend store snapshot

Returns structured JSON that the AI model uses to generate its answer.
"""

from datetime import date as _date_cls
from typing import Any


# ─── Helpers ──────────────────────────────────────────────────────────────────

def _today() -> str:
    return _date_cls.today().isoformat()


def _is_overdue(task: dict) -> bool:
    if task.get("status") == "done":
        return False
    due = task.get("dueDate") or task.get("due_date", "")
    if not due:
        return False
    return due < _today()


def _priority_rank(p: str) -> int:
    return {"critical": 4, "high": 3, "medium": 2, "low": 1}.get(p, 0)


# ─── Tool implementations ─────────────────────────────────────────────────────

def get_projects(args: dict, ctx: dict) -> dict:
    projects = ctx.get("projects", [])
    status_filter = args.get("status", "all")
    if status_filter and status_filter != "all":
        projects = [p for p in projects if p.get("status") == status_filter]
    result = []
    for p in projects:
        result.append({
            "id": p.get("id"),
            "name": p.get("name"),
            "status": p.get("status"),
            "progress": p.get("progress", 0),
            "priority": p.get("priority"),
            "dueDate": p.get("dueDate"),
            "tasksTotal": p.get("tasksTotal", 0),
            "tasksCompleted": p.get("tasksCompleted", 0),
            "memberCount": len(p.get("members", [])),
        })
    return {"projects": result, "count": len(result)}


def get_project_details(args: dict, ctx: dict) -> dict:
    project_id = args.get("project_id", "")
    projects = ctx.get("projects", [])
    tasks = ctx.get("tasks", [])
    project = next((p for p in projects if p.get("id") == project_id or p.get("name", "").lower() == project_id.lower()), None)
    if not project:
        return {"error": f"Project '{project_id}' not found"}
    proj_tasks = [t for t in tasks if t.get("projectId") == project.get("id")]
    overdue = [t for t in proj_tasks if _is_overdue(t)]
    return {
        "id": project.get("id"),
        "name": project.get("name"),
        "description": project.get("description"),
        "status": project.get("status"),
        "progress": project.get("progress", 0),
        "priority": project.get("priority"),
        "startDate": project.get("startDate"),
        "dueDate": project.get("dueDate"),
        "members": [m.get("name") for m in project.get("members", [])],
        "tasksTotal": len(proj_tasks),
        "tasksCompleted": sum(1 for t in proj_tasks if t.get("status") == "done"),
        "tasksInProgress": sum(1 for t in proj_tasks if t.get("status") == "in_progress"),
        "tasksOverdue": len(overdue),
        "overdueTaskTitles": [t.get("title") for t in overdue[:5]],
    }


def get_tasks(args: dict, ctx: dict) -> dict:
    tasks = ctx.get("tasks", [])
    status_filter = args.get("status", "all")
    priority_filter = args.get("priority", "all")
    project_filter = args.get("project_id", "all")
    limit = min(int(args.get("limit", 20)), 50)
    if status_filter != "all":
        tasks = [t for t in tasks if t.get("status") == status_filter]
    if priority_filter != "all":
        tasks = [t for t in tasks if t.get("priority") == priority_filter]
    if project_filter != "all":
        tasks = [t for t in tasks if t.get("projectId") == project_filter or t.get("projectName", "").lower() == project_filter.lower()]
    tasks = sorted(tasks, key=lambda t: t.get("dueDate", "9999"), reverse=False)
    result = []
    for t in tasks[:limit]:
        result.append({
            "id": t.get("id"),
            "title": t.get("title"),
            "status": t.get("status"),
            "priority": t.get("priority"),
            "projectName": t.get("projectName"),
            "assignee": t.get("assignee", {}).get("name", "Unassigned"),
            "dueDate": t.get("dueDate"),
            "isOverdue": _is_overdue(t),
        })
    return {"tasks": result, "count": len(result)}


def get_overdue_tasks(args: dict, ctx: dict) -> dict:
    tasks = ctx.get("tasks", [])
    project_filter = args.get("project_id", "all")
    overdue = [t for t in tasks if _is_overdue(t)]
    if project_filter != "all":
        overdue = [t for t in overdue if t.get("projectId") == project_filter or t.get("projectName", "").lower() == project_filter.lower()]
    overdue.sort(key=lambda t: (t.get("dueDate", ""), -_priority_rank(t.get("priority", "low"))))
    result = []
    for t in overdue:
        result.append({
            "id": t.get("id"),
            "title": t.get("title"),
            "priority": t.get("priority"),
            "projectName": t.get("projectName"),
            "assignee": t.get("assignee", {}).get("name", "Unassigned"),
            "dueDate": t.get("dueDate"),
            "daysPastDue": (_date_cls.today() - _date_cls.fromisoformat(t.get("dueDate", _today()))).days if t.get("dueDate") else 0,
        })
    return {"overdueTasks": result, "count": len(result)}


def get_team_members(args: dict, ctx: dict) -> dict:
    members = ctx.get("members", [])
    tasks = ctx.get("tasks", [])
    status_filter = args.get("status", "all")
    if status_filter != "all":
        members = [m for m in members if m.get("status") == status_filter]
    result = []
    for m in members:
        member_tasks = [t for t in tasks if t.get("assignee", {}).get("id") == m.get("id")]
        result.append({
            "id": m.get("id"),
            "name": m.get("name"),
            "role": m.get("role"),
            "department": m.get("department"),
            "status": m.get("status"),
            "totalTasks": len(member_tasks),
            "completedTasks": sum(1 for t in member_tasks if t.get("status") == "done"),
            "activeTasks": sum(1 for t in member_tasks if t.get("status") != "done"),
        })
    return {"members": result, "count": len(result)}


def get_member_workload(args: dict, ctx: dict) -> dict:
    members = ctx.get("members", [])
    tasks = ctx.get("tasks", [])
    member_id = args.get("member_id", "")
    today = _today()
    # Find member by id or name
    member = next(
        (m for m in members if m.get("id") == member_id or m.get("name", "").lower() == member_id.lower()),
        None
    )
    if not member:
        return {"error": f"Member '{member_id}' not found"}
    mt = [t for t in tasks if t.get("assignee", {}).get("id") == member.get("id")]
    done = [t for t in mt if t.get("status") == "done"]
    active = [t for t in mt if t.get("status") != "done"]
    overdue = [t for t in mt if _is_overdue(t)]
    total = len(mt)
    pct = round((len(done) / total) * 100) if total else 0
    workload_level = "none" if total == 0 else "light" if total <= 2 else "balanced" if total <= 4 else "high"
    return {
        "member": member.get("name"),
        "role": member.get("role"),
        "department": member.get("department"),
        "totalTasks": total,
        "completedTasks": len(done),
        "activeTasks": len(active),
        "overdueTasks": len(overdue),
        "completionRate": pct,
        "workloadLevel": workload_level,
        "activeTitles": [t.get("title") for t in active[:5]],
        "overdueTitles": [t.get("title") for t in overdue[:5]],
    }


def get_project_progress(args: dict, ctx: dict) -> dict:
    projects = ctx.get("projects", [])
    tasks = ctx.get("tasks", [])
    today = _today()
    result = []
    for p in projects:
        pt = [t for t in tasks if t.get("projectId") == p.get("id")]
        overdue_count = sum(1 for t in pt if _is_overdue(t))
        due = p.get("dueDate", "")
        days_remaining = (_date_cls.fromisoformat(due) - _date_cls.today()).days if due else None
        at_risk = (days_remaining is not None and days_remaining < 14 and p.get("progress", 100) < 70) or overdue_count > 0
        result.append({
            "name": p.get("name"),
            "status": p.get("status"),
            "progress": p.get("progress", 0),
            "dueDate": due,
            "daysRemaining": days_remaining,
            "overdueTasks": overdue_count,
            "atRisk": at_risk,
        })
    result.sort(key=lambda x: x.get("progress", 0))
    return {"projects": result}


def get_task_statistics(args: dict, ctx: dict) -> dict:
    tasks = ctx.get("tasks", [])
    today = _today()
    total = len(tasks)
    by_status = {
        "todo": sum(1 for t in tasks if t.get("status") == "todo"),
        "in_progress": sum(1 for t in tasks if t.get("status") == "in_progress"),
        "review": sum(1 for t in tasks if t.get("status") == "review"),
        "done": sum(1 for t in tasks if t.get("status") == "done"),
    }
    by_priority = {
        "low": sum(1 for t in tasks if t.get("priority") == "low"),
        "medium": sum(1 for t in tasks if t.get("priority") == "medium"),
        "high": sum(1 for t in tasks if t.get("priority") == "high"),
        "critical": sum(1 for t in tasks if t.get("priority") == "critical"),
    }
    overdue = sum(1 for t in tasks if _is_overdue(t))
    completion_rate = round((by_status["done"] / total) * 100) if total else 0
    return {
        "total": total,
        "byStatus": by_status,
        "byPriority": by_priority,
        "overdue": overdue,
        "completionRate": completion_rate,
        "criticalAndOverdue": sum(1 for t in tasks if _is_overdue(t) and t.get("priority") in ("critical", "high")),
    }


def get_recent_activity(args: dict, ctx: dict) -> dict:
    # Return last N items derived from tasks (most recently updated)
    tasks = ctx.get("tasks", [])
    limit = min(int(args.get("limit", 8)), 20)
    sorted_tasks = sorted(tasks, key=lambda t: t.get("updatedAt", ""), reverse=True)
    result = []
    for t in sorted_tasks[:limit]:
        result.append({
            "type": "task_update",
            "task": t.get("title"),
            "status": t.get("status"),
            "assignee": t.get("assignee", {}).get("name", "?"),
            "updatedAt": t.get("updatedAt"),
            "projectName": t.get("projectName"),
        })
    return {"recentActivity": result, "count": len(result)}


# ─── Tool registry ────────────────────────────────────────────────────────────

TOOL_FUNCTIONS: dict[str, Any] = {
    "get_projects": get_projects,
    "get_project_details": get_project_details,
    "get_tasks": get_tasks,
    "get_overdue_tasks": get_overdue_tasks,
    "get_team_members": get_team_members,
    "get_member_workload": get_member_workload,
    "get_project_progress": get_project_progress,
    "get_task_statistics": get_task_statistics,
    "get_recent_activity": get_recent_activity,
}


def execute_tool(name: str, args: dict, ctx: dict) -> dict:
    fn = TOOL_FUNCTIONS.get(name)
    if not fn:
        return {"error": f"Unknown tool: {name}"}
    try:
        return fn(args, ctx)
    except Exception as exc:
        return {"error": str(exc)}


# ─── Gemini tool declarations ─────────────────────────────────────────────────

TOOL_DECLARATIONS = [
    {
        "function_declarations": [
            {
                "name": "get_projects",
                "description": "Retrieve all projects with their progress, status, priority, and team member count.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "status": {
                            "type": "string",
                            "description": "Filter by project status. Use 'all' to get every project.",
                            "enum": ["all", "active", "planning", "paused", "completed"],
                        }
                    },
                    "required": [],
                },
            },
            {
                "name": "get_project_details",
                "description": "Get detailed information about a specific project including tasks and overdue items.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "project_id": {
                            "type": "string",
                            "description": "The project ID (e.g. 'p1') or project name.",
                        }
                    },
                    "required": ["project_id"],
                },
            },
            {
                "name": "get_tasks",
                "description": "Retrieve tasks with optional filters. Returns sorted by due date.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "status": {
                            "type": "string",
                            "description": "Filter by task status.",
                            "enum": ["all", "todo", "in_progress", "review", "done"],
                        },
                        "priority": {
                            "type": "string",
                            "description": "Filter by priority.",
                            "enum": ["all", "low", "medium", "high", "critical"],
                        },
                        "project_id": {"type": "string", "description": "Filter by project ID or name. Use 'all' for all projects."},
                        "limit": {"type": "integer", "description": "Maximum tasks to return (default 20, max 50)."},
                    },
                    "required": [],
                },
            },
            {
                "name": "get_overdue_tasks",
                "description": "Get all overdue tasks (past their due date and not completed), sorted by urgency.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "project_id": {"type": "string", "description": "Filter by project ID or name. Use 'all' for all projects."},
                    },
                    "required": [],
                },
            },
            {
                "name": "get_team_members",
                "description": "Retrieve all team members with their task counts and workload.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "status": {
                            "type": "string",
                            "description": "Filter by member status.",
                            "enum": ["all", "active", "inactive"],
                        }
                    },
                    "required": [],
                },
            },
            {
                "name": "get_member_workload",
                "description": "Get detailed workload analysis for a specific team member.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "member_id": {"type": "string", "description": "The member ID (e.g. 'u1') or full name."},
                    },
                    "required": ["member_id"],
                },
            },
            {
                "name": "get_project_progress",
                "description": "Get progress summary for all projects, including at-risk indicators.",
                "parameters": {"type": "object", "properties": {}, "required": []},
            },
            {
                "name": "get_task_statistics",
                "description": "Get aggregate task statistics: counts by status, priority, overdue rate, and completion rate.",
                "parameters": {"type": "object", "properties": {}, "required": []},
            },
            {
                "name": "get_recent_activity",
                "description": "Get recently updated tasks to understand recent team activity.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "limit": {"type": "integer", "description": "Number of recent items to return (default 8, max 20)."},
                    },
                    "required": [],
                },
            },
        ]
    }
]
