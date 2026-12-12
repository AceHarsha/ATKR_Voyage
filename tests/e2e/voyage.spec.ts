import { expect, test } from '@playwright/test';

const VIEWPORTS = [320, 375, 390, 768, 1024, 1440];

test.describe('ATKR Voyage End-to-End Acceptance Suite', () => {
  test('new guest workflow: empty baseline -> complete all 9 tasks -> persistence -> undo -> optional task -> future edit', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    // 1. Fresh visitor sees landing page without fake counts
    await page.goto('/');
    await expect(
      page.getByRole('button', { name: /Get Started in Guest Mode/i })
    ).toBeVisible();
    await page.getByRole('button', { name: /Get Started in Guest Mode/i }).click();

    await page.waitForURL('**/dashboard');
    await expect(page.getByTestId('today-score-percent')).toHaveText('0%');
    await expect(page.getByTestId('cumulative-problems-value')).toHaveText('0');
    await expect(page.getByTestId('current-streak-value')).toHaveText('0d');

    // 2. Navigate to Tasks and complete all 9 tasks (+ overachievement on programming)
    await page.goto('/tasks');
    await expect(
      page.getByRole('heading', { name: 'Daily Mission' })
    ).toBeVisible();

    // Programming: add 3 problems (target 2, overachievement retained)
    const progCard = page.getByTestId('task-card-programming');
    const progAdd = progCard.getByRole('button', {
      name: 'Increase Programming Ability count',
    });
    await progAdd.click();
    await progAdd.click();
    await progAdd.click();
    await expect(progCard).toContainText('3/2');
    await expect(progCard).toContainText('Completed');

    // Mathematics: add 2 problems
    const mathAdd = page
      .getByTestId('task-card-mathematics')
      .getByRole('button', { name: 'Increase Mathematical Ability count' });
    await mathAdd.click();
    await mathAdd.click();

    // Communication: both recorded and posted required
    const commCard = page.getByTestId('task-card-communication');
    await commCard.getByRole('checkbox', { name: 'Video recorded' }).click();
    await expect(commCard).toContainText('Pending');
    await commCard.getByRole('checkbox', { name: 'Video posted' }).click();
    await expect(commCard).toContainText('Completed');

    // Computation Structures: 2 problems + Real system explored
    const compCard = page.getByTestId('task-card-computation');
    const compAdd = compCard.getByRole('button', {
      name: 'Increase Computation Structures count',
    });
    await compAdd.click();
    await compAdd.click();
    await expect(compCard).toContainText('Pending');
    await compCard
      .getByRole('checkbox', { name: 'Real system explored' })
      .click();
    await expect(compCard).toContainText('Completed');

    // Software Development: milestone_completed
    await page
      .getByTestId('task-card-development')
      .getByRole('checkbox', {
        name: 'Meaningful project milestone completed',
      })
      .click();

    // FCC: 1 lesson
    await page
      .getByTestId('task-card-fcc')
      .getByRole('button', { name: 'Increase FCC - freeCodeCamp count' })
      .click();

    // Quant: 4 questions
    const quantAdd = page
      .getByTestId('task-card-quant')
      .getByRole('button', { name: 'Increase Quantitative Aptitude count' });
    for (let i = 0; i < 4; i += 1) await quantAdd.click();

    // VARC: 3 questions
    const varcAdd = page
      .getByTestId('task-card-varc')
      .getByRole('button', { name: 'Increase VARC count' });
    for (let i = 0; i < 3; i += 1) await varcAdd.click();

    // LRDI: 3 questions
    const lrdiAdd = page
      .getByTestId('task-card-lrdi')
      .getByRole('button', { name: 'Increase LRDI count' });
    for (let i = 0; i < 3; i += 1) await lrdiAdd.click();

    await expect(page.getByText('9/9 Core (100%)')).toBeVisible();

    // Verify dashboard shows 100%, 17 actual problems (3+2+2+4+3+3), 1d streak, and Voyager celebrating
    await page.goto('/dashboard');
    await expect(page.getByTestId('today-score-percent')).toHaveText('100%');
    await expect(page.getByTestId('cumulative-problems-value')).toHaveText('17');
    await expect(page.getByTestId('current-streak-value')).toHaveText('1d');
    await expect(page.getByText('Mission complete!')).toBeVisible();

    // Reload browser and confirm IndexedDB persistence
    await page.reload();
    await expect(page.getByTestId('today-score-percent')).toHaveText('100%');
    await expect(page.getByTestId('cumulative-problems-value')).toHaveText('17');

    // 3. Optional task does not change core 9 denominator; Undo works
    await page.goto('/tasks');
    await page.getByRole('button', { name: 'Add Task' }).click();
    await page.getByLabel('Task title').fill('Extra DSA Revision');
    await page.getByRole('button', { name: 'Create Optional Task' }).click();
    await expect(
      page.getByRole('heading', { name: 'Extra DSA Revision' })
    ).toBeVisible();
    await expect(page.getByText('9/9 Core (100%)')).toBeVisible();

    // Test future target edit on Programming Ability
    const progDetailsBtn = page
      .getByTestId('task-card-programming')
      .getByRole('button', { name: 'Details and notes for Programming Ability' });
    await progDetailsBtn.click();
    await page
      .getByTestId('task-card-programming')
      .getByRole('button', { name: 'Edit future target' })
      .click();
    await page.getByLabel(/Target \(programs\)/i).fill('4');
    await page.getByRole('button', { name: 'Schedule Target Change' }).click();
    // Historical today card remains 3/2
    await expect(page.getByTestId('task-card-programming')).toContainText('3/2');

    // Decrement LRDI and test Undo
    await page
      .getByTestId('task-card-lrdi')
      .getByRole('button', { name: 'Decrease LRDI count' })
      .click();
    await expect(page.getByText('8/9 Core')).toBeVisible();
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByText('9/9 Core (100%)')).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('resources, analytics, calendar, projects, communication, focus, and settings workflows', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    // Seed guest mode
    await page.goto('/');
    await page.getByRole('button', { name: /Get Started in Guest Mode/i }).click();
    await page.waitForURL('**/dashboard');

    // Resource Hub: search, add custom HTTP link, safe rel attributes
    await page.goto('/resources');
    await expect(page.getByText('HackerRank Java')).toBeVisible();
    await page.getByLabel('Search learning resources').fill('Nand2Tetris');
    await expect(page.getByText('Nand2Tetris')).toBeVisible();
    const openLink = page.getByRole('link', { name: /^Open$/ }).first();
    await expect(openLink).toHaveAttribute('rel', 'noopener noreferrer');

    await page.getByRole('button', { name: 'Add Custom Link' }).click();
    await page.getByLabel('Title', { exact: true }).fill('CSES Problem Set');
    await page.getByLabel('URL (https://...)').fill('https://cses.fi/problemset/');
    await page.getByRole('button', { name: 'Save Resource' }).click();
    await page.getByLabel('Search learning resources').fill('CSES');
    await expect(page.getByText('CSES Problem Set')).toBeVisible();

    // Project Lab: create project & log contribution
    await page.goto('/projects');
    await page.getByRole('button', { name: 'New Project' }).click();
    await page.getByLabel('Project title').fill('Study Scheduler CLI');
    await page.getByLabel('Problem statement').fill('Helps students plan daily sprints');
    await page.getByRole('button', { name: 'Save Project' }).click();
    await expect(
      page.getByRole('heading', { name: 'Study Scheduler CLI' })
    ).toBeVisible();

    // Communication Lab: log self assessment
    await page.goto('/communication');
    await page.getByLabel('Reflection notes').fill('Practiced clear 90s architecture pitch.');
    await page.getByRole('button', { name: 'Save Practice Log' }).click();
    await expect(page.getByText('Saved!')).toBeVisible();

    // Focus Mode: start timer, reload, verify running, end session
    await page.goto('/focus');
    await page.getByRole('button', { name: 'Start Focus Session' }).click();
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
    await page.getByRole('button', { name: 'End & Record' }).click();
    await expect(page.getByText('Recorded Sessions')).toBeVisible();

    // Analytics & Downloads
    await page.goto('/analytics');
    await expect(page.getByText('Progress Analytics')).toBeVisible();
    const [csvDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'CSV' }).click(),
    ]);
    expect(csvDownload.suggestedFilename()).toContain('.csv');

    const [jsonDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'JSON' }).click(),
    ]);
    expect(jsonDownload.suggestedFilename()).toContain('.json');

    // Calendar
    await page.goto('/calendar');
    await expect(page.getByText('16-Week Contribution Heatmap')).toBeVisible();

    // Settings: display name, theme toggle, .ics download
    await page.goto('/settings');
    await page.getByLabel('Display name').fill('Aarav');
    await page.getByLabel('Theme').selectOption('dark');
    await page.getByRole('button', { name: 'Save Preferences' }).click();
    await expect(page.getByText('Preferences updated!')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    const [icsDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /Download Recurring \.ics/i }).click(),
    ]);
    expect(icsDownload.suggestedFilename()).toBe('atkr-voyage-daily-reminder.ics');

    expect(errors).toEqual([]);
  });

  test('PWA manifest, icons, service worker registration, and offline fallback', async ({
    page,
    context,
  }) => {
    const manifestRes = await page.request.get('/manifest.webmanifest');
    expect(manifestRes.status()).toBe(200);
    const manifest = await manifestRes.json();
    expect(manifest.name).toBe('ATKR Voyage');
    expect(manifest.start_url).toBe('/dashboard');

    for (const icon of manifest.icons) {
      const iconRes = await page.request.get(icon.src);
      expect(iconRes.status()).toBe(200);
    }

    const swRes = await page.request.get('/sw.js');
    expect(swRes.status()).toBe(200);
    expect(swRes.headers()['content-type']).toContain('javascript');

    await page.goto('/dashboard');
    await page.waitForFunction(async () => {
      if (!('serviceWorker' in navigator)) return false;
      const reg = await navigator.serviceWorker.ready;
      return Boolean(reg.active);
    });
    // Visit /offline once online so its route chunks are cached alongside shell
    await page.goto('/offline');
    await expect(page.getByText('Cached Today Mission')).toBeVisible();

    // Go offline and verify /offline loads from SW cache with local task tracker
    await context.setOffline(true);
    await page.goto('/offline');
    await expect(page.getByText('You are currently offline')).toBeVisible();
    await expect(page.getByText('Cached Today Mission')).toBeVisible();
    await context.setOffline(false);
  });

  for (const width of VIEWPORTS) {
    test(`zero horizontal overflow across key routes at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 844 });
      for (const route of [
        '/dashboard',
        '/tasks',
        '/resources',
        '/analytics',
        '/calendar',
        '/settings',
      ]) {
        await page.goto(route);
        await expect(page.locator('main')).toBeVisible();
        const overflow = await page.evaluate(() => {
          return (
            document.documentElement.scrollWidth >
            document.documentElement.clientWidth
          );
        });
        expect(overflow, `Overflow detected on ${route} at ${width}px`).toBe(
          false
        );
      }
    });
  }
});
