# NEXUS Demo Script — 2–3 Minute Presentation

## Purpose

Use this script for video demos, portfolio presentations, and live interview demonstrations.

---

## Setup Checklist (Before Recording)

- [ ] `npm run dev` running at localhost:5173
- [ ] Dark mode active (default)
- [ ] Demo data seeded (automatic on first load)
- [ ] Browser zoom at 100%
- [ ] Window at 1440×900 or wider
- [ ] Backend running (optional — for live AI demo)
- [ ] Browser console closed

---

## Voiceover Script

### Opening (0:00–0:15)

> "NEXUS is a full-stack project management dashboard built with React 19, TypeScript, and Zustand. It combines real-time project tracking, drag-and-drop task management, team workload analytics, and an AI project intelligence layer. Let me show you how it works."

**Screen:** Show the Overview Dashboard.

---

### Dashboard (0:15–0:35)

> "The dashboard gives you an immediate health check of your workspace. These stat cards show total active projects, tasks in progress, overdue items, and team completion rate — all calculated live from your data. Below, you can see the activity feed, upcoming deadlines, and project progress bars."

**Actions:**
1. Point to the four stat cards
2. Scroll down to show the activity feed and deadline cards
3. Show the project progress section

---

### Project Management (0:35–1:00)

> "Navigating to Projects, I can see all projects in a card layout with status, progress, and priority indicators. Let me create a new project."

**Actions:**
1. Click `/projects`
2. Click **New Project** button
3. Fill in: Name = "Website Redesign", Status = Active, Priority = High
4. Submit and show the new card appear
5. Click the project to show the detail view with its tasks

> "Each project has its own detail view with task breakdown and team member assignments."

---

### Kanban Board (1:00–1:35)

> "The Kanban board is where the real workflow happens. Tasks are organised across four columns: To Do, In Progress, In Review, and Completed."

**Actions:**
1. Click `/kanban`
2. Show the four columns with task cards
3. Drag a task card from "To Do" to "In Progress"
4. Show the column counters update automatically
5. Show the filter bar — search by name, filter by priority

> "Drag and drop is fully keyboard-accessible. Task cards show priority, assignee, due date, and an overdue indicator. Dropping a card automatically updates its status across the entire application."

---

### Team Management (1:35–1:55)

> "The Team page shows all members with their workload. The coloured bars indicate whether someone is under-utilised, balanced, or overloaded."

**Actions:**
1. Click `/team`
2. Show the member grid
3. Click a member card to open the profile
4. Show the profile's task breakdown: completed, in progress, overdue, completion percentage

---

### Analytics (1:55–2:15)

> "The Analytics page gives trend data over configurable time windows — 7, 14, 30, or 90 days. This area chart shows tasks completed versus created over time. The bar chart breaks down by project, and the pie chart shows overall status distribution."

**Actions:**
1. Click `/analytics`
2. Toggle the date range from 30d to 7d to show it react
3. Point to the project progress radial chart

---

### AI Assistant (2:15–2:50)

> "Finally, the AI assistant is powered by Gemini 2.0 Flash. It has access to your actual application data through structured tool calls — not a copy of data injected into a prompt. Watch what happens when I ask about overdue tasks."

**Actions:**
1. Click `/ai`
2. Click the suggested prompt: "Which tasks are overdue?"
3. Show the tool call indicator appear ("Analysing overdue tasks…")
4. Wait for the streaming response
5. Ask: "Who has the highest workload?"
6. Show the AI use the workload tool and return a data-grounded answer

> "The AI is read-only — it analyses your data but cannot modify it. All credentials stay server-side, and AI output is sanitized before display to prevent XSS."

---

### Closing (2:50–3:00)

> "NEXUS is built with React 19, TypeScript strict mode, Zustand, dnd-kit, Recharts, and a FastAPI backend. The frontend ships in 20 code-split chunks for fast load times, with 52 unit tests and 23 Playwright end-to-end tests. The full source is on GitHub."

---

## Key Demo Tips

1. **Slow down on drag-and-drop** — it's the most visually impressive feature; let it breathe
2. **Keep the AI response visible** — streaming text is engaging, don't skip past it
3. **Use the dark theme** — it looks more professional on video
4. **If the AI backend isn't running** — mock mode still gives data-driven responses; mention this is intentional (graceful degradation)
5. **Have a task already overdue** — demo data includes overdue tasks so the AI response is immediately interesting

---

## Common Interview Questions During Demo

**"How does drag and drop work?"**
> dnd-kit's `DndContext` + `SortableContext`. On `onDragEnd`, I determine if the card crossed column boundaries and update both `task.status` and the `kanbanOrder` array atomically in Zustand.

**"How does the AI know about my tasks?"**
> The frontend sends a snapshot of the current store state (`context_data`) with every chat request. The backend executes tool functions against this data — the AI never sees the raw store; it calls tools to get structured subsets.

**"What happens if the backend is down?"**
> The entire frontend works without the backend. The AI page falls back to a mock response engine that pattern-matches user queries against the same context data, so it's still data-driven.
