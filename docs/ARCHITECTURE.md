# NEXUS Architecture

## Overview

Nexus is a single-page application (SPA) with an optional Python backend. The frontend is fully self-contained and operates without the backend — the backend only adds live AI intelligence.

---

## Frontend Architecture

```mermaid
flowchart TD
    A["index.html (Vite entry)"] --> B["main.tsx — StrictMode + App"]
    B --> C["BrowserRouter + ErrorBoundary"]
    C --> D["AppLayout (Sidebar + Topbar)"]
    D --> E["Route: / — OverviewPage (eager)"]
    D --> F["Route: /projects — lazy"]
    D --> G["Route: /kanban — lazy"]
    D --> H["Route: /tasks — lazy"]
    D --> I["Route: /team — lazy"]
    D --> J["Route: /analytics — lazy"]
    D --> K["Route: /ai — lazy"]

    E --> L["Zustand Stores"]
    F --> L
    G --> L
    H --> L
    I --> L
    J --> L
    K --> L

    L --> M["useDashboardStore\n(projects + tasks + activity)"]
    L --> N["useTeamStore\n(members)"]
    L --> O["useAIStore\n(conversations)"]
    L --> P["useThemeStore\n(dark/light)"]
    L --> Q["useToastStore\n(notifications)"]
    L --> R["useModalStore\n(dialog state)"]

    M --> S["localStorage\n(nexus-data)"]
    N --> T["localStorage\n(nexus-team)"]
    O --> U["localStorage\n(nexus-ai)"]
```

---

## Backend Architecture

```mermaid
flowchart LR
    FE["Frontend\n/api/chat POST"] --> |"JSON: messages + context_data"| MW["verify_api_key\nDepends"]
    MW --> |"valid"| CH["ChatRequest\nPydantic validation"]
    CH --> |"no GEMINI_API_KEY"| MK["mock_response()\nLocal pattern matching"]
    CH --> |"GEMINI_API_KEY set"| GM["Gemini 2.0 Flash\nGenerativeModel"]
    GM --> |"function_call"| TL["execute_tool()\ntools.py dispatch"]
    TL --> |"result JSON"| GM
    GM --> |"final text"| FE
    MK --> FE
```

---

## Data Flow

```mermaid
flowchart TD
    U["User action\n(create task, drag card, etc.)"] --> ZS["Zustand store action\n(addTask, updateTask, etc.)"]
    ZS --> |"immer mutation"| ST["Store state update"]
    ST --> |"persist middleware"| LS["localStorage serialization"]
    ST --> |"React re-render"| UI["UI update\n(derived selectors)"]

    UI --> |"open AI page"| AS["ai.ts service\nsendMessage()"]
    AS --> |"POST /api/chat"| BE["FastAPI backend"]
    BE --> |"SSE stream / JSON"| AS
    AS --> |"streaming chunks"| AIS["useAIStore\n(append message tokens)"]
    AIS --> |"re-render"| AIP["AIPage chat UI"]
```

---

## AI Tool Execution Flow

```mermaid
sequenceDiagram
    participant U as User
    participant FE as React (AIPage)
    participant BE as FastAPI
    participant GE as Gemini 2.0 Flash
    participant TL as tools.py

    U->>FE: Types message
    FE->>BE: POST /api/chat/stream {messages, context_data}
    BE->>GE: send_message(user_msg, tools=TOOL_DECLARATIONS)
    GE-->>BE: function_call: get_overdue_tasks({})
    BE->>TL: execute_tool("get_overdue_tasks", {}, ctx)
    TL-->>BE: {overdueTasks: [...], count: 3}
    BE->>GE: FunctionResponse(result=JSON)
    GE-->>BE: Final text response
    BE-->>FE: SSE: data: {type:"text", content:"..."}
    FE-->>U: Streamed markdown rendered via DOMPurify
```

---

## State Persistence

All Zustand stores use the `persist` middleware with `localStorage`:

| Store key | Contents | Size estimate |
|---|---|---|
| `nexus-data` | Projects, tasks, activities, kanban order | ~100 KB for 50 tasks |
| `nexus-team` | Team members | ~10 KB |
| `nexus-ai` | Chat conversation history | ~50 KB |
| `nexus-theme` | `dark` or `light` | Negligible |
| `nexus-sidebar` | Collapsed state | Negligible |

> **Note:** `localStorage` has a ~5 MB browser limit. For teams with thousands of tasks, migrate to a database backend.

---

## CSS Architecture

Nexus uses **Tailwind CSS v4** in CSS custom property (design token) mode — no `tailwind.config.js` needed.

Tokens defined in `src/index.css`:

```css
:root {
  --bg: #0f1117;
  --surface: #1a1d27;
  --surface-el: #22263a;
  --border: #2e3347;
  --accent: #6366f1;
  --txt: #f1f5f9;
  --txt-2: #94a3b8;
  /* ... */
}
[data-theme="light"] {
  --bg: #f8fafc;
  --surface: #ffffff;
  /* ... */
}
```

Components reference tokens exclusively: `text-[var(--txt)]`, `bg-[var(--surface)]`, etc.

---

## Code Splitting Strategy

| Route | Load strategy | Reason |
|---|---|---|
| `/` (Overview) | Eager | Critical path — first paint |
| All other routes | `React.lazy` + `Suspense` | Defer non-critical JS |

Build output: 20 JS chunks, 2587 modules transformed. Analytics and AI pages load only when visited.
