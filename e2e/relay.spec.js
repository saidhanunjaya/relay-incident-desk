import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
const rows = (page) => page.locator('button.line');
const button = (page, name) => page.getByRole('button', { name, exact: true });
test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(rows(page).first()).toBeVisible();
});
test('create, resolve and prepare printable postmortem', async ({ page }) => {
  await button(page, 'New incident').click();
  await page.locator('[name=title]').fill('Browser incident');
  await page.locator('[name=owner]').fill('Operator');
  await button(page, 'Create incident').click();
  const row = rows(page).filter({ hasText: 'Browser incident' });
  await row.click();
  await page.locator('[name=status]').selectOption('Resolved');
  await page.locator('[name=note]').fill('Restored');
  await button(page, 'Save changes').click();
  await expect(row).toContainText('Resolved');
  await row.click();
  await button(page, 'Generate postmortem').click();
  for (const name of ['Root cause', 'Resolution', 'Preventive action'])
    await page.getByLabel(name).fill('Test ' + name);
  await expect(button(page, 'Print / Save PDF')).toBeEnabled();
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByText('Test Preventive action', { exact: true }).last()).toBeVisible();
  await expect(page.locator('.report')).toContainText('Restored');
});
test('two writers keep the winning note', async ({ page, context }) => {
  const other = await context.newPage();
  await other.goto('/');
  for (const tab of [page, other]) await rows(tab).filter({ hasText: 'Checkout requests' }).click();
  await other.locator('[name=note]').fill('Losing draft');
  await page.locator('[name=note]').fill('Winning update');
  await button(page, 'Save changes').click();
  await expect(other.locator('dialog')).toContainText('another session');
  const response = other.waitForResponse((r) => r.request().method() === 'PUT');
  await button(other, 'Save changes').click();
  expect((await response).status()).toBe(409);
  await expect(other.locator('[name=note]')).toHaveValue('Losing draft');
  await page.reload();
  await rows(page).filter({ hasText: 'Checkout requests' }).click();
  await expect(page.locator('.history')).toContainText('Winning update');
  await expect(page.locator('.history')).not.toContainText('Losing draft');
});
test('combined filters, CSV and keyboard reset', async ({ page }) => {
  const count = await rows(page).count();
  await page.getByLabel('Search', { exact: true }).fill('payments-api');
  await page.getByLabel('Filter severity').selectOption('Critical');
  await page.getByLabel('Filter status').selectOption('Investigating');
  await expect(rows(page)).toHaveCount(1);
  const download = page.waitForEvent('download');
  await button(page, 'CSV').click();
  const data = await readFile(await (await download).path(), 'utf8');
  expect(data).toContain('payments-api');
  expect(data).not.toContain('edge-gateway');
  await button(page, 'Clear filters').press('Enter');
  await expect(rows(page)).toHaveCount(count);
  await expect(page.getByLabel('Search', { exact: true })).toBeFocused();
});
test('mobile navigation and drawer fit', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await button(page, 'Filters').click();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBeTruthy();
  await rows(page).first().click();
  await expect(page.locator('dialog')).toBeInViewport();
  await button(page, 'Close').click();
  await button(page, 'Services').click();
  await expect(page.locator('.health').first()).toBeVisible();
});
test('recover from a failed refresh', async ({ page }) => {
  await page.route('**/api/desk', (route) => route.abort(), { times: 1 });
  await button(page, 'Refresh').click();
  await expect(page.getByRole('alert')).toBeVisible();
  await button(page, 'Refresh').click();
  await expect(page.getByRole('alert')).toHaveCount(0);
});
