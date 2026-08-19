import { expect, test } from '@playwright/test';
import { goToRecipes, loginAsAdmin } from './helpers/auth';

test('E2E 1 — valid admin login opens dashboard and protected pages', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Login' }).click();
  await loginAsAdmin(page);

  await expect(page.getByText('Owner console')).toBeVisible();
  await expect(page.locator('.navbar__user-name')).not.toHaveText('');

  await goToRecipes(page);
  await expect(page.locator('app-recipe-card').first()).toBeVisible({ timeout: 20_000 });

  await page.goto('/admin/workers');
  await expect(page.getByRole('heading', { name: 'Worker management' })).toBeVisible();
});
