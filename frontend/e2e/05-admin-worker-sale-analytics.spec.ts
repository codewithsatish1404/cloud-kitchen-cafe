import { expect, test } from '@playwright/test';
import { goToRecipes, login, loginAsAdmin } from './helpers/auth';

test.describe.serial('E2E 5–8 — worker sale, admin approve, verify, analytics', () => {
  const stamp = Date.now();
  const workerEmail = `e2e.worker.${stamp}@cafe.test`;
  const workerPassword = 'E2eWorker1!';
  const workerName = `E2E Worker ${stamp}`;

  test('E2E 6 — admin approves a pending worker', async ({ page }) => {
    await page.goto('/register');
    await page.getByLabel('Full name').fill(workerName);
    await page.getByLabel('Email').fill(workerEmail);
    await page.locator('input[formControlName="password"]').fill(workerPassword);
    await page.getByRole('button', { name: 'Register' }).click();
    await expect(page.getByText(/pending admin approval/i)).toBeVisible();

    await login(page, workerEmail, workerPassword);
    await expect(page.getByText(/pending admin approval/i)).toBeVisible();
    await expect(page).toHaveURL(/\/login/);

    await loginAsAdmin(page);
    await page.getByRole('link', { name: 'Workers' }).click();
    await expect(page).toHaveURL(/\/admin\/workers/);

    const row = page.locator('li').filter({ hasText: workerEmail });
    await expect(row).toBeVisible();
    await row.getByRole('button', { name: 'Approve' }).click();
    await expect(page.locator('li').filter({ hasText: workerEmail }).getByRole('button', { name: 'Deactivate' })).toBeVisible();
  });

  test('E2E 5 — approved worker submits a sale from a recipe card', async ({ page }) => {
    await login(page, workerEmail, workerPassword);
    await expect(page).toHaveURL(/\/recipes/);
    await expect(page.locator('app-recipe-card').first()).toBeVisible({ timeout: 20_000 });

    const card = page.locator('app-recipe-card').first();
    await card.getByRole('button', { name: 'Add recipe' }).click();
    const dialog = page.getByRole('dialog', { name: 'Confirm recipe sale' });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: '+' }).click();
    await dialog.getByRole('button', { name: 'Confirm' }).click();
    await expect(dialog.getByText(/submitted for admin verification/i)).toBeVisible();
  });

  test('E2E 7 — admin verifies the pending sale', async ({ page }) => {
    await loginAsAdmin(page);
    await page.getByRole('link', { name: 'Sale verify' }).click();
    await expect(page).toHaveURL(/\/admin\/sales/);

    const row = page.locator('li').filter({ hasText: workerName });
    await expect(row).toBeVisible({ timeout: 20_000 });
    await row.getByRole('button', { name: 'Verify' }).click();
    await expect(page.locator('li').filter({ hasText: workerName })).toHaveCount(0);
  });

  test('E2E 8 — admin dashboard shows analytics KPIs', async ({ page }) => {
    await loginAsAdmin(page);
    await expect(page.getByRole('link', { name: 'Dashboard' })).toBeVisible();
    await page.getByRole('link', { name: 'Dashboard' }).click();
    await expect(page).toHaveURL(/\/admin\/dashboard/);
    await expect(page.getByText('Total sales / revenue')).toBeVisible();
    await expect(page.getByText('Number of orders')).toBeVisible();
    await expect(page.getByText('Sale growth %')).toBeVisible();
    await expect(page.getByText('Orders growth %')).toBeVisible();
    await expect(page.locator('.stat-card').first()).toBeVisible();
  });
});
