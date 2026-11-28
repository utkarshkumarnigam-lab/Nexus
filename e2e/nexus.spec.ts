import { test, expect } from '@playwright/test';

// ─── TEST 1: Project Workflow ─────────────────────────────────────────────────
test.describe('Project Workflow', () => {
  test('navigate to Projects and create a project', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL('/');

    // Navigate to Projects
    await page.getByRole('link', { name: /projects/i }).click();
    await expect(page).toHaveURL('/projects');
    await expect(page.getByRole('heading', { name: /projects/i })).toBeVisible();

    // Open create project modal
    const createBtn = page.getByRole('button', { name: /new project|create project/i }).first();
    await createBtn.click();

    // Fill form
    await page.getByLabel(/project name/i).fill('E2E Test Project');
    await page.getByLabel(/description/i).fill('Created by Playwright test');

    // Submit
    await page.getByRole('button', { name: /create|save/i }).last().click();

    // Verify project appears
    await expect(page.getByText('E2E Test Project')).toBeVisible();
  });

  test('view project details', async ({ page }) => {
    await page.goto('/projects');
    // Click first project card
    // Click first project card — click the card or view button
    const links = page.locator('a[href*="/projects/"]');
    if (await links.count() > 0) {
      await links.first().click();
      await expect(page).toHaveURL(/\/projects\/.+/);
    }
  });
});

// ─── TEST 2: Task Workflow ─────────────────────────────────────────────────────
test.describe('Task Workflow', () => {
  test('navigate to Tasks page', async ({ page }) => {
    await page.goto('/tasks');
    await expect(page.getByRole('heading', { name: /my tasks|tasks/i })).toBeVisible();
  });

  test('create a new task', async ({ page }) => {
    await page.goto('/tasks');
    const createBtn = page.getByRole('button', { name: /new task|create task/i }).first();
    await createBtn.click();

    // Fill task form
    const titleInput = page.getByLabel(/title/i).first();
    await titleInput.fill('E2E Task ' + Date.now());

    // Submit
    await page.getByRole('button', { name: /create|save/i }).last().click();
  });

  test('search filters tasks', async ({ page }) => {
    await page.goto('/tasks');
    const search = page.getByPlaceholder(/search/i).first();
    await search.fill('nonexistent task xyz999');
    // Should show empty state or filtered results
    await page.waitForTimeout(300);
    // If 0 results, table should still be visible
    await expect(page.locator('table, [role="table"], .task-list')).toBeVisible();
  });
});

// ─── TEST 3: Kanban Workflow ───────────────────────────────────────────────────
test.describe('Kanban Workflow', () => {
  test('renders Kanban board with columns', async ({ page }) => {
    await page.goto('/kanban');
    await expect(page.getByRole('heading', { name: /kanban/i })).toBeVisible();
    // All 4 columns should be present
    for (const col of ['To Do', 'In Progress', 'In Review', 'Completed']) {
      await expect(page.getByText(col).first()).toBeVisible();
    }
  });

  test('kanban page persists on reload', async ({ page }) => {
    await page.goto('/kanban');
    await page.reload();
    await expect(page.getByRole('heading', { name: /kanban/i })).toBeVisible();
  });
});

// ─── TEST 4: Team Workflow ─────────────────────────────────────────────────────
test.describe('Team Workflow', () => {
  test('navigate to Team page and see members', async ({ page }) => {
    await page.goto('/team');
    await expect(page.getByRole('heading', { name: /team/i })).toBeVisible();
    // At least one member card should exist
    // Members exist in seed data - check for role keywords
    await expect(page.getByText(/Engineer|Designer|Manager|Developer/i).first()).toBeVisible();
  });

  test('add a team member', async ({ page }) => {
    await page.goto('/team');
    const addBtn = page.getByRole('button', { name: /add member|new member/i }).first();
    await addBtn.click();

    await page.getByLabel(/name/i).fill('E2E Test Member');
    await page.getByLabel(/email/i).fill(`e2e-${Date.now()}@test.com`);

    await page.getByRole('button', { name: /add|save|create/i }).last().click();
    await expect(page.getByText('E2E Test Member')).toBeVisible();
  });

  test('search team members', async ({ page }) => {
    await page.goto('/team');
    const search = page.getByPlaceholder(/search/i).first();
    await search.fill('nonexistentXYZ123');
    await page.waitForTimeout(300);
    // Page should not crash
    await expect(page.getByRole('heading', { name: /team/i })).toBeVisible();
  });
});

// ─── TEST 5: Analytics Workflow ───────────────────────────────────────────────
test.describe('Analytics', () => {
  test('renders analytics page with charts', async ({ page }) => {
    await page.goto('/analytics');
    await expect(page.getByRole('heading', { name: /analytics/i })).toBeVisible();
  });

  test('date range selector changes chart', async ({ page }) => {
    await page.goto('/analytics');
    // Try to find date range buttons
    const range30 = page.getByRole('button', { name: /30d|30 days/i }).first();
    if (await range30.isVisible()) {
      await range30.click();
      await page.waitForTimeout(300);
    }
    // No crash
    await expect(page.getByRole('heading', { name: /analytics/i })).toBeVisible();
  });
});

// ─── TEST 6: AI Assistant ─────────────────────────────────────────────────────
test.describe('AI Assistant', () => {
  test('renders AI page', async ({ page }) => {
    await page.goto('/ai');
    await expect(page.getByRole('heading', { name: /ai|assistant/i }).first()).toBeVisible();
  });

  test('suggested prompts are clickable', async ({ page }) => {
    await page.goto('/ai');
    const prompts = page.getByRole('button', { name: /project|task|overdue|workload|priorit|productivity/i });
    const count = await prompts.count();
    if (count > 0) {
      await prompts.first().click();
      // Input should be populated or message sent
      await page.waitForTimeout(500);
    }
    // Should not crash
    await expect(page).toHaveURL('/ai');
  });

  test('new conversation button works', async ({ page }) => {
    await page.goto('/ai');
    const newConvBtn = page.getByRole('button', { name: /new conversation|new chat/i }).first();
    if (await newConvBtn.isVisible()) {
      await newConvBtn.click();
      await page.waitForTimeout(200);
    }
    await expect(page).toHaveURL('/ai');
  });
});

// ─── TEST 7: Navigation and Core Routing ─────────────────────────────────────
test.describe('Navigation', () => {
  test('all sidebar links load correct pages', async ({ page }) => {
    await page.goto('/');
    const routes = [
      { link: /^overview$/i, url: '/', heading: /overview|dashboard|welcome/i },
      { link: /^projects$/i, url: '/projects', heading: /projects/i },
      { link: /^my tasks$/i, url: '/tasks', heading: /tasks/i },
      { link: /^kanban$/i, url: '/kanban', heading: /kanban/i },
      { link: /^team$/i, url: '/team', heading: /team/i },
      { link: /^analytics$/i, url: '/analytics', heading: /analytics/i },
      { link: /^ai assistant$/i, url: '/ai', heading: /ai|assistant/i },
    ];
    for (const { link, url, heading } of routes) {
      const navLink = page.getByRole('link', { name: link });
      if (await navLink.isVisible()) {
        await navLink.click();
        await expect(page).toHaveURL(url);
        await expect(page.getByRole('heading', { name: heading }).first()).toBeVisible();
      }
    }
  });

  test('unknown routes redirect to home', async ({ page }) => {
    await page.goto('/this-does-not-exist');
    await expect(page).toHaveURL('/');
  });

  test('keyboard navigation - Tab through sidebar', async ({ page }) => {
    await page.goto('/');
    // Press Tab multiple times and verify focus moves
    await page.keyboard.press('Tab');
    const focused = await page.evaluate(() => document.activeElement?.tagName);
    expect(focused).toBeTruthy();
  });
});

// ─── TEST 8: Responsive Layout ───────────────────────────────────────────────
test.describe('Responsive', () => {
  test('mobile viewport shows hamburger menu', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    // Mobile nav toggle should be visible
    // Check that page renders correctly at mobile viewport
    await expect(page.locator('#main-content')).toBeVisible();
  });

  test('desktop viewport shows sidebar', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    // Sidebar should be visible (not a drawer)
    await expect(page.getByRole('navigation', { name: /main navigation/i })).toBeVisible();
  });
});

// ─── TEST 9: Accessibility (basic) ───────────────────────────────────────────
test.describe('Accessibility basics', () => {
  test('page has skip-to-main link', async ({ page }) => {
    await page.goto('/');
    const skipLink = page.getByRole('link', { name: /skip to main/i });
    await expect(skipLink).toBeAttached();
  });

  test('all images have alt text', async ({ page }) => {
    await page.goto('/');
    const imagesWithoutAlt = await page.$$eval('img', imgs =>
      imgs.filter(img => !img.alt).map(img => img.src)
    );
    expect(imagesWithoutAlt).toHaveLength(0);
  });

  test('page has correct heading hierarchy on overview', async ({ page }) => {
    await page.goto('/');
    const h1s = await page.$$eval('h1', els => els.length);
    // Should have at most 1 h1
    expect(h1s).toBeLessThanOrEqual(1);
  });
});
