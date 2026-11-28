# NEXUS Technology Stack

## Frontend

### React 19
- **Why:** Latest stable React with concurrent features, `useOptimistic`, improved `Suspense` and `lazy` behaviour.
- **Key usage:** `React.lazy` + `Suspense` for per-route code splitting. `ErrorBoundary` class components for per-route error isolation.

### TypeScript 7.0 (strict mode)
- `noUnusedLocals: true`, `noUnusedParameters: true`, `strict: true`
- `tsconfig.test.json` has relaxed rules so test files are excluded from production strictness.
- Path alias `@/` → `src/` via `tsconfig.json` + `vite.config.ts`.

### Vite 8.3
- Build tool. `@vitejs/plugin-react` for SWC-based JSX transform.
- Dev proxy: `/api` → `http://localhost:8000` (avoids CORS in development).
- `build.rollupOptions` not customised — Vite's default chunking produces 20 JS chunks.

### Tailwind CSS 4 (Vite plugin mode)
- **No `tailwind.config.js`** — v4 uses CSS `@theme` and custom properties exclusively.
- Design tokens in `src/index.css` via CSS custom properties, consumed with `var(--token)` in class strings.
- Responsive utilities (`sm:`, `md:`, `lg:`) work identically to v3.

### Zustand 5
- **Why:** Minimal boilerplate, no context provider required, works with `React.strict`.
- **5 stores:** `useDashboardStore`, `useTeamStore`, `useAIStore`, `useThemeStore`, `useToastStore`, `useModalStore`.
- All stores use `persist` middleware serialising to `localStorage`.
- `immer` middleware **not** used — mutations are written as pure functional updates.

### React Router 7
- `BrowserRouter` (not `HashRouter`) — requires SPA fallback rule on host (provided in `vercel.json`).
- Routes: `/`, `/projects`, `/projects/:id`, `/tasks`, `/kanban`, `/team`, `/team/:id`, `/analytics`, `/calendar`, `/settings`, `/ai`.
- 404 → redirect to `/` via `<Navigate to="/" replace />`.

### dnd-kit
- **Packages:** `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/modifiers`, `@dnd-kit/utilities`.
- Used in `KanbanBoard.tsx` with `DndContext`, `SortableContext`, `useSortable`, `DragOverlay`.
- Collision detection: `closestCorners` for cross-column movement.
- Keyboard accessibility built-in; touch support via pointer events.

### Recharts 3
- Used in `AnalyticsPage.tsx` and `AnalyticsChart.tsx`.
- Chart types: `AreaChart`, `BarChart`, `PieChart`, `LineChart`, `RadarChart`.
- `ResponsiveContainer` wraps all charts for fluid width.

### Radix UI
- Provides accessible primitive components: `Dialog`, `DropdownMenu`, `Select`, `Popover`, `ScrollArea`, `Tooltip`, `Avatar`, `Separator`.
- All Radix components are unstyled — custom Tailwind classes applied via `className`.

### DOMPurify 3
- Applied in `MarkdownRenderer.tsx` to sanitize AI-generated HTML before `dangerouslySetInnerHTML`.
- Allowlist: block-level and inline text tags only. `script`, `iframe`, `form`, `style` attributes forbidden.

---

## Backend

### FastAPI
- Chosen for: Python type hints, Pydantic v2 request validation, async support, automatic OpenAPI docs at `/docs`.
- Two AI endpoints: `/api/chat` (JSON response) and `/api/chat/stream` (SSE streaming).

### Pydantic v2
- `ChatRequest`, `Message`, `ContextData` models with `@field_validator` decorators.
- Input limits enforced: `MAX_MESSAGES = 50`, `MAX_CONTENT_LENGTH = 8192`.

### google-generativeai 0.8+
- `GenerativeModel("gemini-2.0-flash")` with `TOOL_DECLARATIONS` for function-calling.
- Multi-turn function calling loop (max 5 iterations) in both endpoints.
- Graceful fallback to `mock_response()` when `GEMINI_API_KEY` is empty.

### Uvicorn
- ASGI server with `--reload` for development. Production: `uvicorn main:app --host 0.0.0.0 --port $PORT`.

---

## Testing

### Vitest 5
- jsdom environment for DOM simulation.
- Global test APIs (`describe`, `it`, `expect`) without import.
- Coverage via `@vitest/coverage-v8`.

### React Testing Library 16
- `render`, `screen`, `fireEvent`, `userEvent` for component testing.
- Custom `renderWithRouter` and `renderWithBrowserRouter` helpers in `src/test/utils.tsx`.

### Playwright 1.65
- Chromium + Mobile Safari browsers.
- 23 scenarios across 9 user journey groups.
- `webServer` in `playwright.config.ts` auto-starts Vite before tests run.

### oxlint
- Fast Rust-based linter (no ESLint dependency). Config in `.oxlintrc.json`.
- Run: `npm run lint`.

---

## Developer Experience

| Tool | Purpose |
|---|---|
| `npm run dev` | Vite HMR dev server |
| `npm run build` | Production build (`tsc -b && vite build`) |
| `npm run lint` | oxlint |
| `npm test` | Vitest unit tests |
| `npm run test:coverage` | Coverage report |
| `npm run test:e2e` | Playwright E2E |
| `npm run preview` | Preview production build locally |
