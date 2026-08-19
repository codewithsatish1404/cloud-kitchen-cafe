import { expect, test } from '@playwright/test';
import { adminCredentials } from './helpers/env';
import { login } from './helpers/auth';

test('E2E 2 — invalid login shows an error and stays on login', async ({ page }) => {
  const { email } = adminCredentials();
  await login(page, email, 'not-the-real-password');

  await expect(page.getByText(/invalid email or password/i)).toBeVisible();
  await expect(page).toHaveURL(/\/login/);

  await page.goto('/recipes');
  await expect(page).toHaveURL(/\/login/);
});
