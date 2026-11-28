# NEXUS Engineering Decisions

This document records the key technical decisions made during the development of NEXUS and the reasoning behind each choice.

---

## 1. localStorage over a Database

**Decision:** Use Zustand `persist` with `localStorage` instead of a database.

**Reasoning:**
- Zero infrastructure cost for a portfolio/demo application
- No backend dependency for the frontend to function
- Zustand's `persist` middleware handles serialisation/deserialisation transparently
- Simple to demonstrate to interviewers without cloud setup

**Trade-off:** Data is browser-local and not shared between devices or users. A production SaaS would require PostgreSQL + a backend API for mutations.

**Migration path:** Replace `persist` with API calls to a database-backed REST or GraphQL API. The store action signatures remain identical — only the persistence layer changes.

---

## 2. Zustand over Redux or React Context

**Decision:** Zustand 5 for all global state.

**Reasoning:**
- No boilerplate (no actions, reducers, action types files)
- No `Provider` component needed — stores are accessed anywhere
- `persist` middleware built-in
- `immer` optional (not used here — simpler functional updates)
- Excellent TypeScript inference
- 1 KB gzipped vs Redux Toolkit's 15 KB

**Trade-off:** No Redux DevTools time-travel debugging. Zustand has its own devtools middleware but it is less mature.

---

## 3. Tailwind CSS v4 CSS-vars Mode

**Decision:** Tailwind CSS v4 with no config file; all tokens as CSS custom properties.

**Reasoning:**
- v4 CSS custom property tokens enable seamless dark/light theming with a single `data-theme` attribute toggle — no JavaScript involvement
- Tokens are available in both Tailwind classes (`bg-[var(--surface)]`) and plain CSS
- v4's Vite plugin replaces the PostCSS pipeline entirely

**Trade-off:** v4 has a different API surface from v3. Some community Tailwind plugins still target v3. The `@tailwindcss/vite` plugin is used instead of `@tailwindcss/postcss`.

---

## 4. Optional Backend Architecture

**Decision:** The AI backend is optional and the app degrades gracefully to mock mode.

**Reasoning:**
- Interviewers/reviewers can run just `npm run dev` and see a fully functional dashboard
- Mock mode uses local pattern-matching against the same `context_data` the backend receives — so the AI insights are still data-driven, just not LLM-generated
- Prevents the interview demo from breaking when no API key is available

---

## 5. React.lazy + Suspense Code Splitting

**Decision:** Eager-load only the Overview page; lazy-load all other routes.

**Reasoning:**
- Overview is the first screen users see — it must render immediately
- Analytics and AI pages include large dependencies (Recharts, DOMPurify) that inflate the initial bundle
- 20 JS chunks vs 1 monolithic bundle reduces LCP (Largest Contentful Paint) for first-time visitors

**Implementation:** `React.lazy(() => import(...))` with `<Suspense fallback={<PageLoader />}>` and a per-route `<ErrorBoundary>`.

---

## 6. DOMPurify for AI Markdown

**Decision:** DOMPurify sanitize with an explicit allowlist before `dangerouslySetInnerHTML`.

**Reasoning:**
- AI-generated content is external and untrusted — even if Gemini's output is generally safe, the tool function results could contain user-supplied strings from task titles, project names, etc.
- An allowlist approach (only permit known-safe tags) is safer than a denylist
- Forbids `script`, `iframe`, `object`, `embed`, `form`, `style` attributes

---

## 7. dnd-kit over react-beautiful-dnd

**Decision:** dnd-kit for Kanban drag and drop.

**Reasoning:**
- `react-beautiful-dnd` is deprecated (last release 2022, React 18 strict mode issues)
- dnd-kit is actively maintained, supports React 19, has keyboard accessibility built-in, and uses the Pointer Events API (better touch support)
- Modular: `@dnd-kit/core` + `@dnd-kit/sortable` can be tree-shaken independently

---

## 8. FastAPI over Express/Next.js API Routes

**Decision:** Python FastAPI for the AI backend.

**Reasoning:**
- `google-generativeai` Python SDK is the primary/most feature-complete SDK
- Pydantic v2 gives free request validation with field-level error messages
- FastAPI's automatic OpenAPI docs (`/docs`) are useful for development
- Python is the natural language for AI/ML work

**Trade-off:** Requires a separate Python runtime. A Next.js API route would eliminate this. However, the Python SDK has significantly more examples and documentation for Gemini function-calling.

---

## 9. Gemini Function-Calling Architecture

**Decision:** Use structured function/tool calling instead of injecting raw data into the system prompt.

**Reasoning:**
- Injecting all tasks/projects as a JSON blob in the system prompt would quickly exhaust the context window for large datasets
- Tool calling lets the AI request exactly the data it needs — `get_overdue_tasks` returns only overdue items, not the entire task list
- The tool execution layer is a security boundary: the AI cannot modify data, only read structured summaries
- Easier to add new data types: add a tool function + declaration, no prompt engineering needed

---

## 10. TypeScript Strict Mode

**Decision:** `strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true`.

**Reasoning:**
- Catches bugs at compile time that would otherwise surface at runtime
- Enforces explicit null checking for optional fields
- Makes refactoring safe — the compiler reports all usages

**Trade-off:** Test files are excluded from these rules (via `tsconfig.test.json`) to avoid unnecessary friction in test code.
