import { expect, test } from '@playwright/test';

async function alertTotal(page: import('@playwright/test').Page, testId: string) {
  const el = page.getByTestId(testId);
  await expect(el).toHaveAttribute('data-value', /\d+/);
  return Number(await el.getAttribute('data-value'));
}

test('AC1 (FR3, FR5): filtering to one division and PM shows only matching rows, and each alert names a PM or coordinator', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('job-row').first()).toBeVisible();
  const allRows = await page.getByTestId('job-row').count();
  expect(allRows).toBeGreaterThanOrEqual(20);

  await page.getByLabel('Division').selectOption('Roofing');
  await expect(page).toHaveURL(/division=Roofing/);
  await page.getByLabel('PM', { exact: true }).selectOption('CH');
  await expect(page).toHaveURL(/pm=CH/);

  const rows = page.getByTestId('job-row');
  await expect(rows).not.toHaveCount(allRows);
  const n = await rows.count();
  expect(n).toBeGreaterThan(0);
  for (let i = 0; i < n; i++) {
    await expect(rows.nth(i).locator('[data-col=division]')).toHaveText('Roofing');
    await expect(rows.nth(i).locator('[data-col=pm]')).toHaveText('CH');
  }

  // Every alert in the filtered list names a specific person and their role.
  const alerts = page.getByTestId('alert-item');
  const an = await alerts.count();
  expect(an).toBeGreaterThan(0);
  for (let i = 0; i < an; i++) {
    await expect(alerts.nth(i).getByTestId('recipient')).toHaveText(/^[A-Z][a-z]+ [A-Z][a-z]+ \((PM|Coordinator)\)$/);
  }

  // Scenario A: the Roofing "Estimate overdue" alert goes to coordinator Chris H.
  await alerts.filter({ hasText: 'Estimate overdue' }).first().getByRole('link').first().click();
  await expect(page).toHaveURL(/\/alerts\/inspEst--ROF-24103/);
  await expect(page.getByTestId('alert-recipient')).toContainText('Chris Hale');
  await expect(page.getByTestId('alert-recipient')).toContainText('Coordinator');
});

test('AC2 (FR2): customer "Garcia Residence" shows jobs in two divisions on one record', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Garcia Residence' }).first().click();
  await expect(page).toHaveURL(/\/customers\/c-garcia/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Garcia Residence');
  const jobs = page.getByTestId('customer-job');
  await expect(jobs).toHaveCount(2);
  await expect(jobs.filter({ hasText: 'Mitigation' })).toHaveCount(1);
  await expect(jobs.filter({ hasText: 'Reconstruction' })).toHaveCount(1);
  await expect(page.getByTestId('customer-divisions')).toHaveText(/Mitigation.*Reconstruction|Reconstruction.*Mitigation/);
});

test('AC3 (FR6, FR4, FR5): changing a threshold on /rules updates the URL, and reloading or sharing it reproduces the alert set', async ({ page, browser }) => {
  await page.goto('/rules');
  const before = await alertTotal(page, 'rules-alert-total');

  await page.getByLabel('Estimate → Contract threshold (days)').fill('7');
  await expect(page).toHaveURL(/estContract\.days=7/);
  await page.getByLabel('Estimate → Contract routing').selectOption('Coordinator');
  await expect(page).toHaveURL(/estContract\.route=coordinator/);

  await expect.poll(() => alertTotal(page, 'rules-alert-total')).toBeGreaterThan(before);
  const after = await alertTotal(page, 'rules-alert-total');

  // Newly triggered Estimate → Contract alerts route to the job's coordinator.
  const contractAlerts = page.getByTestId('alert-item').filter({ hasText: 'Contract overdue' });
  expect(await contractAlerts.count()).toBeGreaterThan(0);
  for (const item of await contractAlerts.all()) {
    await expect(item.getByTestId('recipient')).toContainText('(Coordinator)');
  }

  const shared = page.url();
  await page.reload();
  await expect(page.getByLabel('Estimate → Contract threshold (days)')).toHaveValue('7');
  expect(await alertTotal(page, 'rules-alert-total')).toBe(after);

  // A fresh visitor with the shared link (no cookies, new context) sees the same set,
  // and the dashboard agrees with the rules page.
  const ctx = await browser.newContext();
  const other = await ctx.newPage();
  await other.goto(shared);
  expect(await alertTotal(other, 'rules-alert-total')).toBe(after);
  await other.getByRole('link', { name: 'Dashboard' }).click();
  await expect(other).toHaveURL(/estContract\.days=7/);
  expect(await alertTotal(other, 'alert-total')).toBe(after);
  await ctx.close();
});

test('AC4 (FR7): "Send test alert" always produces a log entry — Simulated when Microsoft 365 is not configured', async ({ page }) => {
  await page.goto('/alerts/inspEst--ROF-24103');
  const preview = page.getByTestId('email-preview');
  await expect(preview).toContainText('Okafor – Hail Roof Replacement');
  await expect(preview).toContainText('Chris Hale');

  const log = page.getByTestId('send-log-entry');
  const before = await log.count();
  await page.getByRole('button', { name: 'Send test alert' }).click();
  await expect(log).toHaveCount(before + 1);
  await expect(log.first()).toContainText('Simulated');
  await expect(log.first()).toContainText('chris.h@example.com');

  // The log is the visitor's own (cookie), so it survives a reload on any instance.
  await page.reload();
  await expect(page.getByTestId('send-log-entry')).toHaveCount(before + 1);
});

test('AC5 (FR8, FR9): /reports shows each PM\'s five cycle-time averages next to the company average, and AR buckets add up', async ({ page }) => {
  await page.goto('/reports');
  const pmRows = page.getByTestId('pm-row');
  await expect(pmRows).toHaveCount(5);
  for (const row of await pmRows.all()) {
    await expect(row.getByTestId('avg')).toHaveCount(5);
    await expect(row.getByTestId('open-alerts')).toHaveText(/^\d+$/);
  }
  const company = page.getByTestId('company-row');
  await expect(company).toContainText('Company average');
  await expect(company.getByTestId('avg')).toHaveCount(5);

  const totalRow = page.getByTestId('ar-total-row');
  const buckets = totalRow.locator('[data-bucket]');
  await expect(buckets).toHaveCount(4);
  let sum = 0;
  for (const b of await buckets.all()) sum += Number(await b.getAttribute('data-value'));
  const open = Number(await page.getByTestId('ar-open-total').getAttribute('data-value'));
  expect(open).toBeGreaterThan(0);
  expect(sum).toBe(open);

  // Each division row also adds up to its own total.
  for (const row of await page.getByTestId('ar-division-row').all()) {
    let s = 0;
    for (const b of await row.locator('[data-bucket]').all()) s += Number(await b.getAttribute('data-value'));
    expect(s).toBe(Number(await row.getByTestId('ar-row-total').getAttribute('data-value')));
  }
});

test('Edge: dashboard shows alert counts by rule and division, and every rule fires at least once on the seed', async ({ page }) => {
  await page.goto('/');
  const matrix = page.getByTestId('alert-matrix');
  for (const label of ['Estimate overdue', 'Contract overdue', 'Start overdue', 'Construction over duration', 'Invoice unpaid']) {
    const cell = matrix.locator(`[data-rule-total="${label}"]`);
    await expect(cell).toBeVisible();
    expect(Number(await cell.getAttribute('data-value'))).toBeGreaterThan(0);
  }
});

test('Edge: a garbage threshold in the URL falls back to the default, and an alert that no longer fires says so', async ({ page }) => {
  await page.goto('/rules?estContract.days=abc');
  await expect(page.getByLabel('Estimate → Contract threshold (days)')).toHaveValue('14');

  // REC-24109 has waited 70 days for a contract; at a 90-day threshold it does not fire.
  await page.goto('/alerts/estContract--REC-24109?estContract.days=90');
  await expect(page.getByText('This alert is not triggered under the current rule settings')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Send test alert' })).toHaveCount(0);
});
