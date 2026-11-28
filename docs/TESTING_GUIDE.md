# NEXUS Testing Guide

**Updated:** 2026-11-29  
**Stack:** Vitest + React Testing Library + Playwright

---

## Quick Start

```bash
# Install dependencies (first time only)
npm install

# Run all unit tests
npm test

# Run tests in watch mode (during development)
npm run test:watch

# Run tests with coverage report
npm run test:coverage

# Open Vitest UI (interactive browser UI)
npm run test:ui

# Run E2E tests (requires dev server running)
npm run test:e2e

# Install Playwright browsers (first time)
npx playwright install
```

---

## Test Architecture

```
src/
└── test/
    ├── setup.ts          ← jsdom mocks, jest-dom setup, global teardown
    ├── utils.tsx          ← renderWithRouter, renderWithBrowserRouter helpers
    ├── utils.test.ts      ← Pure utility function tests
    ├── stores.test.ts     ← Zustand store unit tests
    ├── Button.test.tsx    ← Button component
    ├── Avatar.test.tsx    ← Avatar component
    ├── Badge.test.tsx     ← Badge component
    ├── StatCard.test.tsx  ← StatCard dashboard component
    └── ErrorBoundary.test.tsx ← Error boundary behavior

e2e/
└── nexus.spec.ts         ← Playwright end-to-end tests (9 test groups)
```

---

## Configuration Files

| File | Purpose |
|---|---|
| `vitest.config.ts` | Vitest setup — jsdom, globals, coverage, exclude e2e |
| `tsconfig.test.json` | Relaxed TS rules for test files + jest-dom types |
| `tsconfig.json` | Strict production TS (excludes `src/test/`) |
| `playwright.config.ts` | Playwright browsers, baseURL, webServer setup |

---

## Writing a New Unit Test

```typescript
// src/test/MyComponent.test.tsx
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MyComponent } from '@/components/MyComponent';

describe('MyComponent', () => {
  it('renders correctly', () => {
    render(<MyComponent label="Hello" />);
    expect(screen.getByText('Hello')).toBeInTheDocument();
  });
});
```

**Rules:**
- Use `vi.fn()` for mocks
- Use `userEvent` from `@testing-library/user-event` for interactions (not `fireEvent`)
- Use `act()` from `@testing-library/react` when mutating Zustand stores
- Use `vi.useFakeTimers()` for time-dependent logic
- Always `mockRestore()` spies in tests

---

## Writing a Store Test

```typescript
import { act } from '@testing-library/react';

it('adds a project', async () => {
  const { useDashboardStore } = await import('@/stores/index');
  act(() => { useDashboardStore.setState({ projects: [] }); });
  act(() => { useDashboardStore.getState().addProject({ id: 'p1', ... }); });
  expect(useDashboardStore.getState().projects).toHaveLength(1);
});
```

**Key patterns:**
- Use dynamic `import()` to get a fresh store reference
- Call `localStorage.clear()` in `beforeEach` to prevent persist hydration interference
- Wrap all Zustand mutations in `act()`

---

## Writing an E2E Test

```typescript
// e2e/my-feature.spec.ts
import { test, expect } from '@playwright/test';

test('user can create a project', async ({ page }) => {
  await page.goto('/projects');
  await page.getByRole('button', { name: /new project/i }).click();
  await page.getByLabel(/name/i).fill('My Project');
  await page.getByRole('button', { name: /create/i }).click();
  await expect(page.getByText('My Project')).toBeVisible();
});
```

**E2E rules:**
- Use role-based selectors (`getByRole`) over CSS selectors
- Use `page.getByLabel()` for form inputs
- Avoid `page.waitForTimeout()` — prefer `page.waitForSelector()` or assertions
- Dev server auto-starts via `webServer` in `playwright.config.ts`

---

## Running Specific Tests

```bash
# Run a single test file
npx vitest run src/test/stores.test.ts

# Run tests matching a pattern
npx vitest run --reporter=verbose -t "addTask"

# Run E2E for a specific spec
npx playwright test e2e/nexus.spec.ts

# Run E2E for a specific test
npx playwright test --grep "Project Workflow"

# Run E2E on mobile viewport
npx playwright test --project="Mobile Safari"
```

---

## Coverage Reports

```bash
npm run test:coverage
# Opens: coverage/index.html
```

Coverage is tracked for all files except:
- `src/test/**`
- `src/main.tsx`
- `src/vite-env.d.ts`
- Config files

---

## Mock Patterns

### Mock window APIs (already in setup.ts)
- `localStorage` — in-memory mock
- `window.matchMedia` — returns `matches: false`
- `ResizeObserver` — no-op
- `IntersectionObserver` — no-op

### Mock fetch / API calls
```typescript
import { vi } from 'vitest';
global.fetch = vi.fn().mockResolvedValue({
  ok: true,
  json: async () => ({ status: 'ok' }),
});
```

### Mock timers
```typescript
vi.useFakeTimers();
vi.setSystemTime(new Date('2026-11-29T10:00:00Z'));
// ... test
vi.useRealTimers(); // in afterEach
```
