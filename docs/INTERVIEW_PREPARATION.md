# NEXUS Interview Preparation

## Project Overview for Interviewers

NEXUS is a full-stack SaaS project management dashboard built to demonstrate proficiency in React 19, TypeScript, Zustand state management, drag-and-drop UI, data visualisation, and AI integration with Gemini 2.0 Flash.

> **Honest note:** This project was developed iteratively over 7 phases using AI-assisted development. The candidate should be able to explain every technical decision and trade-off documented here, as the architecture, component design, and implementation choices reflect deliberate engineering decisions.

---

## Architecture Explanation

### How the application is structured

"NEXUS is a React SPA with a FastAPI backend for AI features. The frontend is completely self-contained — all data lives in Zustand stores persisted to localStorage. The backend only exists to proxy Gemini API calls, which keeps the API key server-side.

The router is React Router 7 with BrowserRouter. All routes except the Overview page are lazy-loaded with `React.lazy` and wrapped in `<Suspense>` and `<ErrorBoundary>` for resilience and performance.

State is split into 6 Zustand stores by domain: Dashboard (projects + tasks), Team, AI conversations, Theme, Toast notifications, and Modal visibility. Each store uses Zustand's `persist` middleware."

---

## 25 Technical Interview Questions & Answers

### React

**Q1. Why did you use `React.lazy` for route-level code splitting but not for component-level splitting?**

Route-level splitting gives the biggest bang for the least complexity. Each page boundary is a natural loading point that the user understands (a navigation action). Component-level splitting would add complexity without meaningful benefit for components that are always used together on the same page.

---

**Q2. How does your `ErrorBoundary` work and why did you use a class component?**

React Error Boundaries must be class components — the `componentDidCatch` and `getDerivedStateFromError` lifecycle methods are not available in function components (as of React 19). The ErrorBoundary catches render errors in its children, sets `hasError: true` state, and renders a fallback UI with retry and go-home buttons. Each route gets its own boundary so an error in one page doesn't break the whole app.

---

**Q3. What is the difference between `useCallback`, `useMemo`, and when did you use them in NEXUS?**

`useCallback` memoises a function reference; `useMemo` memoises a computed value. Both prevent unnecessary re-renders of child components that receive them as props. In NEXUS, the most expensive computations are task filtering and analytics chart data preparation — these are good candidates for `useMemo`. The Kanban board's drag handlers are candidates for `useCallback`. However, premature memoisation adds complexity; profile first with React DevTools before optimising.

---

**Q4. How does the Kanban board handle cross-column drag and drop?**

`DndContext` from dnd-kit wraps the entire board. Each column is a `SortableContext` with its own `items` array (task IDs). On `onDragEnd`, I check whether `active.id` (dragged card) and `over.id` (drop target) belong to different columns. If so, I update `task.status` to the new column's status AND update `kanbanOrder` to remove from the source column and insert at the correct position in the target. If same column, I only reorder within `kanbanOrder` using `arrayMove` from dnd-kit utilities.

---

**Q5. What is `DragOverlay` and why do you need it?**

`DragOverlay` renders a copy of the dragged item that follows the cursor, positioned using a fixed portal. Without it, the original card would be torn out of the DOM during drag, causing a visual gap. The overlay gives smooth drag feedback while the original item becomes a placeholder. It's rendered outside the scroll containers so it's never clipped.

---

**Q6. Explain the `useSortable` hook signature.**

```typescript
const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id });
```
- `attributes` / `listeners` go on the draggable element to handle keyboard and pointer events
- `setNodeRef` registers the DOM node with dnd-kit
- `transform` / `transition` are applied as CSS to animate position changes
- `isDragging` is true when this specific item is being dragged (use it to dim the original)

---

### TypeScript

**Q7. What does TypeScript strict mode enforce that isn't on by default?**

`strict: true` enables: `strictNullChecks` (no implicit null/undefined), `noImplicitAny`, `strictFunctionTypes`, `strictBindCallApply`, `strictPropertyInitialization`, and `noImplicitThis`. In NEXUS I additionally enabled `noUnusedLocals` and `noUnusedParameters` to prevent dead code accumulating.

---

**Q8. How did you type the Zustand stores?**

Each store is defined with an interface for its state + actions:
```typescript
interface DashboardStore {
  projects: Project[];
  tasks: Task[];
  addProject: (p: Omit<Project, 'id' | 'createdAt'>) => void;
  updateTask: (id: string, patch: Partial<Task>) => void;
  // ...
}
const useDashboardStore = create<DashboardStore>()(persist((set) => ({ ... }), { name: 'nexus-data' }));
```
The `create<DashboardStore>()` call gives full type inference on the returned hook.

---

**Q9. What is a discriminated union and where would you use it in a task manager?**

A discriminated union uses a shared literal type field to narrow variants:
```typescript
type TaskEvent =
  | { type: 'created'; task: Task }
  | { type: 'status_changed'; taskId: string; from: TaskStatus; to: TaskStatus }
  | { type: 'deleted'; taskId: string };
```
TypeScript narrows `TaskEvent` to the correct variant inside a `switch (event.type)` block. In NEXUS, `ActivityType` is a string union used for the same purpose.

---

**Q10. Explain the `Partial<T>`, `Omit<T, K>` and `Pick<T, K>` utility types with examples from NEXUS.**

- `Partial<Task>` — makes all Task fields optional. Used in `updateTask(id, patch: Partial<Task>)` so callers only provide changed fields.
- `Omit<Project, 'id' | 'createdAt'>` — used in `addProject` so the caller doesn't supply auto-generated fields.
- `Pick<TeamMember, 'id' | 'name' | 'avatar'>` — used to extract a minimal user reference where full member data isn't needed.

---

### State Management

**Q11. Why Zustand over Redux Toolkit?**

Zustand is 1 KB gzipped vs RTK's 15 KB. It has zero boilerplate — no action creators, no reducers, no slices. For a dashboard SPA with 6 domains of state, Zustand's flat store-per-domain model is simpler to reason about and test. RTK's DevTools advantage is real but not worth the complexity for a portfolio project. For a large team codebase with many contributors, RTK's conventions might be preferred.

---

**Q12. How does Zustand's `persist` middleware work?**

It wraps the store creator and hooks into `getItem`/`setItem` on a storage engine (default: `localStorage`). On store creation, it reads the initial state from storage and merges it with the in-memory default state. On every `set` call, it serialises the new state to storage. The `name` option is the storage key. The `partialize` option (not used in NEXUS) lets you persist only a subset of state.

---

**Q13. How do you prevent stale closures in Zustand actions?**

Zustand's `set` and `get` are always stable references — they don't close over state at definition time. Actions written as `(set, get) => ({ ... })` can call `get()` to read the current state at the moment of invocation, avoiding stale closure bugs that plague `useState`-based reducers.

---

### Performance

**Q14. What is LCP and how does your code splitting strategy affect it?**

LCP (Largest Contentful Paint) measures when the largest visible element has rendered. By eager-loading only the Overview page and lazy-loading Analytics + AI pages (which include Recharts and DOMPurify), the initial JS bundle is significantly smaller. Users on the Overview page don't pay for Analytics' Recharts until they navigate there.

---

**Q15. What is `contain: layout style` in CSS and why did you add it to card components?**

CSS `contain` tells the browser that changes inside the element don't affect the outside layout. `layout` prevents layout recalculations from propagating upward in the tree; `style` prevents custom property inheritance from causing cascade recalculations. On a dashboard with 50+ task cards, this significantly reduces paint cost during drag-and-drop.

---

**Q16. What webpack/Vite optimisations would you apply to reduce the 833 KB vendor bundle?**

The main chunk includes React, Recharts, all Radix UI primitives, and dnd-kit. Options:
1. **Manual chunk grouping** — split Recharts into its own chunk since it's only used in Analytics
2. **Radix UI selective import** — import only used primitives, not the entire package
3. **Tree-shaking verification** — ensure lodash (if present) uses `lodash-es` for tree-shaking
4. **Dynamic import of Recharts** inside `AnalyticsPage` — already lazy loaded at page level

---

### API & AI

**Q17. What is Server-Sent Events (SSE) and how did you implement streaming in the AI chat?**

SSE is a unidirectional HTTP streaming protocol where the server sends `data: ...\n\n` lines over a persistent connection. In FastAPI, `StreamingResponse(generate(), media_type="text/event-stream")` with an `async def generate()` function yields SSE chunks. On the frontend, `EventSource` or `fetch` with `ReadableStream` reads the chunks incrementally. NEXUS uses `fetch` + `ReadableStream` to stream text tokens to the AI chat UI.

---

**Q18. What is Gemini function-calling and why is it better than prompt injection for data access?**

Prompt injection would embed a JSON dump of all tasks into the system prompt — quickly exhausting the context window and including unnecessary data. Function-calling lets the model request exactly the data it needs by calling named tools with specific arguments. The backend executes the tool and returns structured JSON. The model uses the result to generate a grounded response. This is safer (the AI can only read, not write), more scalable (tools return filtered subsets), and more accurate (no hallucination of statistics).

---

**Q19. How is the API key kept secure?**

The `GEMINI_API_KEY` lives only in `backend/.env`, which is listed in `.gitignore`. It is never sent to the frontend. The Vite proxy (`/api` → `http://localhost:8000`) means the frontend communicates with its own dev server, which forwards to the backend — the API key is never in the browser bundle. In production, the frontend is configured with the backend's deployed URL via `VITE_API_BASE_URL`, not the API key itself.

---

**Q20. What is DOMPurify and why do you use it even though Gemini's output is "safe"?**

Defence in depth. The AI's responses include user-supplied data — task titles, project names, member names — which pass through Gemini's output. A project named `<script>alert(1)</script>` would cause XSS if rendered without sanitization. DOMPurify with an explicit allowlist (only known-safe HTML tags) ensures that even if Gemini includes unexpected markup, it's stripped before `dangerouslySetInnerHTML`.

---

### Testing

**Q21. What is the difference between unit tests and integration tests in the NEXUS test suite?**

Unit tests (in `src/test/`) test isolated functions and components: utility functions like `formatDate`, individual UI components like `Button`, and Zustand store actions in isolation with a fresh store per test. Integration tests would test combined flows — e.g. "creating a project updates the dashboard stat card" — exercising multiple units together. The E2E tests in `e2e/` are closer to full integration: they drive a real browser through user journeys.

---

**Q22. How do you test a Zustand store?**

```typescript
import { renderHook, act } from '@testing-library/react';
import { useDashboardStore } from '@/stores';

beforeEach(() => useDashboardStore.setState(useDashboardStore.getInitialState()));

it('addProject increases project count', () => {
  const { result } = renderHook(() => useDashboardStore());
  act(() => result.current.addProject({ name: 'Test', ... }));
  expect(result.current.projects).toHaveLength(initialCount + 1);
});
```
The key is resetting state before each test to prevent cross-test pollution.

---

**Q23. Why use Vitest instead of Jest?**

Vitest is native to Vite — it shares the same module resolution, transforms, and config. Jest requires separate Babel or SWC setup to handle TypeScript and ES modules. Vitest is 2–10x faster for Vite projects and supports the same `describe`/`it`/`expect` API, making migration from Jest trivial.

---

### Accessibility

**Q24. What accessibility features does NEXUS implement?**

- **Skip-to-main link:** `<a href="#main-content" className="sr-only focus:not-sr-only">Skip to main content</a>` — keyboard users can bypass the sidebar
- **Focus-visible outlines:** Global CSS ensures keyboard focus is always visible
- **ARIA labels:** `role="status"` on page loader, `aria-label="Main content"` on `<main>`, `role="alert"` on error boundary
- **Keyboard drag-and-drop:** dnd-kit provides built-in keyboard navigation for Kanban cards
- **`prefers-reduced-motion`:** Disables animations for users who opt out in OS settings
- **Semantic HTML:** Proper `<main>`, `<nav>`, `<button>` elements throughout

---

**Q25. What would you add to NEXUS in a next iteration?**

1. **Database persistence** (PostgreSQL + Prisma) — the most critical production requirement
2. **Authentication** (Supabase Auth or NextAuth) — multi-user support
3. **Real-time updates** (WebSockets) — live collaboration indicators
4. **Calendar view** — the placeholder page exists, needs a calendar library like `react-big-calendar`
5. **Automated CI/CD** — GitHub Actions for lint + test on every PR
6. **PWA support** — offline-capable with service worker
7. **Comprehensive E2E coverage** — the 23 Playwright tests cover happy paths; edge cases need coverage

---

## Talking About AI-Assisted Development

If asked about AI assistance during development:

> "I used AI-assisted development to accelerate implementation across 7 phases. I'm fully comfortable discussing every architectural decision — why Zustand over Redux, why dnd-kit over react-beautiful-dnd, how the Gemini function-calling loop works, how DOMPurify's allowlist sanitizes AI output. The AI helped me write code faster, but I directed every technical decision and can explain and extend any part of this codebase."

This is an honest, professional answer. Never claim sole authorship; be confident in your understanding.

---

## Common Follow-up Questions

| Question | Key point |
|---|---|
| "Show me the data flow for creating a task" | User fills form → `addTask(task)` → Zustand updates project counters + kanbanOrder + tasks array → persist to localStorage → UI re-renders |
| "How would you add real-time?" | Replace `localStorage` persistence with API calls; add a WebSocket hook that pushes store updates on other clients |
| "Why not Next.js?" | Nexus is a pure SPA — no SSR needed. Next.js would add complexity without benefit. The API is handled by a separate Python service. |
| "How do you handle concurrent drags?" | dnd-kit prevents concurrent drags at the library level — only one `active` item exists in `DndContext` at a time |
