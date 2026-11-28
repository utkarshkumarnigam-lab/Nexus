# Nexus — Professional SaaS Project Management Dashboard

> A full-stack, AI-powered project management platform built with React 19, TypeScript, Zustand, FastAPI and Gemini 2.0 Flash.

---

## Problem Statement

Modern engineering teams rely on scattered tools — Jira for tasks, Slack for updates, spreadsheets for analytics — with no unified view of project health. Managers spend hours aggregating data instead of making decisions.

**Nexus** solves this by combining project tracking, Kanban task management, team workload analytics, and an AI project intelligence layer into a single cohesive dashboard.

---

## Solution

Nexus provides a production-grade SaaS interface where teams can:

- Track projects from planning to completion with real-time progress metrics
- Manage tasks on a drag-and-drop Kanban board with priority and assignee filtering
- Monitor team workload with visual indicators and burnout alerts
- Query live application data via an AI assistant (Gemini 2.0 Flash) using structured function-calling tools
- View analytics trends across any time window with interactive Recharts visualisations

---

## Features

### ✅ Implemented

| Feature | Description |
|---|---|
| **Dashboard** | Live stat cards, activity feed, project progress bars, upcoming deadlines |
| **Projects** | Full CRUD — create, edit, archive, delete projects with status tracking |
| **Task Management** | Create/edit tasks with priority, assignee, due date, tags and status |
| **Kanban Board** | dnd-kit drag-and-drop across 4 columns with keyboard accessibility |
| **Team Management** | Member CRUD, role/department filters, activate/deactivate |
| **Member Profiles** | Individual workload summaries, assigned tasks, completion rates |
| **Analytics** | Recharts line, bar, pie charts; date-range selector; project progress view |
| **AI Assistant** | Gemini 2.0 Flash chat with 9 structured data tools and streaming responses |
| **Dark/Light Theme** | CSS custom property tokens, persistent preference |
| **Responsive Layout** | Mobile-first sidebar, collapsible navigation |
| **Accessibility** | Skip-to-main link, focus-visible outlines, ARIA labels, keyboard navigation |
| **Error Boundaries** | Per-route React error boundaries with retry and home buttons |
| **Code Splitting** | React.lazy + Suspense for all non-critical routes |
| **XSS Protection** | DOMPurify sanitization on all AI markdown output |
| **Backend Auth** | Optional `NEXUS_API_SECRET` header auth (timing-safe `secrets.compare_digest`) |
| **Testing** | 52 unit tests (Vitest + RTL), 23 E2E scenarios (Playwright) |

### 🔮 Planned (not yet implemented)
- Calendar view (placeholder page exists)
- Settings page (placeholder page exists)
- Real-time collaboration (WebSocket)
- PostgreSQL persistence (currently localStorage)
- File attachments
- Email notifications

---

## Technology Stack

### Frontend
| Technology | Version | Purpose |
|---|---|---|
| React | 19.3 | UI framework |
| TypeScript | 7.0 | Type safety |
| Vite | 8.3 | Build tool |
| Tailwind CSS | 4.3 (CSS-vars mode) | Styling |
| Zustand | 5.1 | State management |
| React Router | 7.18 | Client-side routing |
| dnd-kit | 6.3 / 10.0 | Drag and drop |
| Recharts | 3.11 | Data visualisation |
| Radix UI | Various | Accessible primitives |
| Lucide React | 1.77 | Icons |
| DOMPurify | 3.5 | XSS sanitization |

### Backend
| Technology | Version | Purpose |
|---|---|---|
| Python | 3.11+ | Runtime |
| FastAPI | 0.111+ | API framework |
| Uvicorn | 0.30+ | ASGI server |
| google-generativeai | 0.8+ | Gemini SDK |
| Pydantic | 2.0+ | Request validation |

### Testing
| Tool | Purpose |
|---|---|
| Vitest | Unit and component tests |
| React Testing Library | Component rendering |
| Playwright | End-to-end browser tests |
| jsdom | DOM environment for unit tests |

---

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                    Browser (React)                   │
│  ┌──────────┐  ┌──────────┐  ┌────────────────────┐ │
│  │ Zustand  │  │   Pages  │  │   dnd-kit / Charts  │ │
│  │  Stores  │  │ (Lazy)   │  │   Radix UI / Lucide │ │
│  └────┬─────┘  └──────────┘  └────────────────────┘ │
│       │ localStorage persist                         │
└───────┼─────────────────────────────────────────────┘
        │ /api proxy (Vite dev) → fetch (prod)
        ▼
┌─────────────────────────────────────────────────────┐
│               FastAPI Backend (Python)               │
│  ┌────────────┐  ┌──────────────┐  ┌─────────────┐  │
│  │ /api/chat  │  │  tools.py    │  │  Gemini 2.0 │  │
│  │ /api/chat/ │→ │ 9 tool fns   │  │  Flash API  │  │
│  │  stream    │  │ (read-only)  │  │             │  │
│  └────────────┘  └──────────────┘  └─────────────┘  │
└─────────────────────────────────────────────────────┘
```

**Key architecture decisions:**
- **No database** — all state persisted to `localStorage` via Zustand `persist` middleware. Zero infrastructure cost for a demo/portfolio.
- **AI is read-only** — the backend tools layer only reads the context data sent by the frontend; it cannot mutate any state.
- **Backend is optional** — the frontend works fully without the backend (AI features fall back to a mock response engine).
- **CSS design tokens** — Tailwind CSS v4 uses CSS custom properties (`--accent`, `--bg`, `--txt`) for theming instead of a config file.

---

## Folder Structure

```
nexus/
├── backend/                  # FastAPI AI backend
│   ├── main.py               # App entry, routes, Pydantic models, auth
│   ├── tools.py              # 9 AI tool implementations + Gemini declarations
│   ├── requirements.txt      # Python dependencies
│   ├── start.bat             # Windows dev server launcher
│   └── .env.example          # Environment variable template
│
├── docs/                     # Technical documentation
│   ├── ARCHITECTURE.md
│   ├── API_REFERENCE.md
│   ├── DATABASE_SCHEMA.md
│   ├── TECH_STACK.md
│   ├── PROJECT_DECISIONS.md
│   ├── INTERVIEW_PREPARATION.md
│   ├── DEMO_SCRIPT.md
│   ├── TESTING_GUIDE.md
│   ├── SECURITY_REVIEW.md
│   ├── ACCESSIBILITY_REPORT.md
│   └── PERFORMANCE_REPORT.md
│
├── e2e/                      # Playwright end-to-end tests
│   └── nexus.spec.ts
│
├── public/                   # Static assets
│   ├── favicon.svg
│   └── icons.svg
│
├── src/
│   ├── components/           # Reusable UI components
│   │   ├── ai/               # MarkdownRenderer
│   │   ├── dashboard/        # StatCard, ActivityFeed, AnalyticsChart, etc.
│   │   ├── kanban/           # KanbanBoard, KanbanColumn, KanbanCard
│   │   ├── layout/           # Sidebar, Topbar
│   │   ├── projects/         # ProjectCard, ProjectForm
│   │   ├── tasks/            # TaskForm, TaskRow
│   │   ├── team/             # MemberCard, MemberForm
│   │   └── ui/               # Avatar, Badge, Button, Toast, ErrorBoundary, etc.
│   │
│   ├── data/                 # Seed data (index.ts)
│   ├── hooks/                # useMediaQuery, useSearch, useTheme
│   ├── layouts/              # AppLayout (sidebar + topbar shell)
│   ├── pages/                # Route-level page components
│   ├── services/             # ai.ts (fetch wrappers for /api/chat)
│   ├── stores/               # Zustand stores (index.ts, aiStore.ts)
│   ├── test/                 # Vitest unit + component tests
│   ├── types/                # TypeScript interfaces and type aliases
│   └── utils/                # cn(), formatDate(), getInitials(), etc.
│
├── index.html                # Vite entry point + meta tags
├── vite.config.ts            # Vite + Tailwind CSS v4 + path aliases
├── vitest.config.ts          # Test config (jsdom, coverage)
├── playwright.config.ts      # E2E test config
├── tsconfig.json             # Root TypeScript config
└── package.json
```

---

## Screenshots

> *Run the application locally to see the live UI. Demo data is seeded automatically on first load.*

Key screens:
- **Dashboard** — `/` — stat cards, activity feed, deadlines, project progress
- **Projects** — `/projects` — card grid with CRUD modals
- **Kanban** — `/kanban` — 4-column drag-and-drop board
- **Team** — `/team` — member grid with workload bars
- **Analytics** — `/analytics` — Recharts visualisations
- **AI Assistant** — `/ai` — Gemini-powered chat

---

## Installation

### Prerequisites
- Node.js 20+
- npm 10+
- Python 3.11+ (for AI features)

### Frontend

```bash
git clone https://github.com/YOUR_USERNAME/nexus.git
cd nexus

# Install dependencies
npm install

# Start development server
npm run dev
# → http://localhost:5173
```

### Backend (optional — required for live AI features)

```bash
cd backend

# Create and activate a virtual environment
python -m venv .venv
.venv\Scripts\activate        # Windows
# source .venv/bin/activate   # macOS/Linux

# Install Python dependencies
pip install -r requirements.txt

# Configure environment
copy .env.example .env
# Edit .env and add your GEMINI_API_KEY

# Start the backend
uvicorn main:app --reload --port 8000
# → http://localhost:8000
```

> Without a backend, the AI Assistant still works in **mock mode** — it analyses your data locally without calling Gemini.

---

## Environment Configuration

### Frontend

No environment variables are required for local development. The Vite dev server proxies `/api` to `http://localhost:8000` automatically.

For production deployment, set:

```
VITE_API_BASE_URL=https://your-backend-url.com
```

### Backend (`backend/.env`)

```env
# Required for live AI features
GEMINI_API_KEY=your_gemini_api_key_here

# Optional: protect the API in production (leave blank for local dev)
# Generate: python -c "import secrets; print(secrets.token_hex(32))"
NEXUS_API_SECRET=

# Server port (default 8000)
PORT=8000

# CORS allowed origins (comma-separated)
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:5174
```

Get a free Gemini API key at: https://aistudio.google.com/app/apikey

---

## API Documentation

The backend exposes two AI endpoints:

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/health` | Health check — returns AI mode (live/mock) |
| `POST` | `/api/chat` | Single-turn AI chat with tool calling |
| `POST` | `/api/chat/stream` | Streaming SSE AI chat |

Request body for `/api/chat`:
```json
{
  "messages": [
    { "role": "user", "content": "Which tasks are overdue?" }
  ],
  "context_data": {
    "projects": [...],
    "tasks": [...],
    "members": [...]
  }
}
```

**AI Tools available:**
`get_projects`, `get_project_details`, `get_tasks`, `get_overdue_tasks`, `get_team_members`, `get_member_workload`, `get_project_progress`, `get_task_statistics`, `get_recent_activity`

Full API reference: [`docs/API_REFERENCE.md`](docs/API_REFERENCE.md)

---

## Testing

```bash
# Unit and component tests (52 tests)
npm test

# Watch mode
npm run test:watch

# Coverage report
npm run test:coverage

# E2E tests (requires Playwright browsers)
npx playwright install
npm run test:e2e

# Lint
npm run lint
```

Test results (Phase 6 verified):
- **Unit tests**: 7 files, 52 tests — all passing
- **E2E tests**: 23 scenarios across 9 user journeys
- **TypeScript**: `tsc --noEmit` → 0 errors
- **npm audit**: 0 vulnerabilities

---

## Deployment

### Frontend — Vercel (recommended)

1. Push to GitHub
2. Import repository at [vercel.com/new](https://vercel.com/new)
3. Framework preset: **Vite**
4. Build command: `npm run build`
5. Output directory: `dist`
6. Add `vercel.json` for SPA routing (already included)

### Backend — Render / Railway / Fly.io

```bash
# Render: add start command
uvicorn main:app --host 0.0.0.0 --port $PORT

# Environment variables to set in dashboard:
GEMINI_API_KEY=...
NEXUS_API_SECRET=...
ALLOWED_ORIGINS=https://your-nexus.vercel.app
```

Full deployment guide: [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)

---

## Future Improvements

1. **PostgreSQL persistence** — Replace localStorage with a proper database using Prisma or SQLAlchemy
2. **Authentication** — Add user accounts with NextAuth or Supabase Auth
3. **Real-time collaboration** — WebSocket presence indicators and live updates
4. **Calendar view** — Full calendar integration for deadline visualisation
5. **File attachments** — Task file uploads via S3-compatible storage
6. **Email notifications** — Deadline reminders via SendGrid or Resend
7. **Mobile app** — React Native or PWA conversion
8. **Webhook integrations** — GitHub, Slack, Jira two-way sync
9. **Advanced AI** — RAG over project history, automated sprint planning
10. **Multi-tenancy** — Workspace isolation for SaaS deployment

---

## Licence

MIT — see [LICENSE](LICENSE) for details.
