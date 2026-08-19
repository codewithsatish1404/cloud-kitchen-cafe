import { expect, type Page } from '@playwright/test';
import { adminCredentials } from './env';

export async function login(page: Page, email: string, password: string): Promise<void> {
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'Login' })).toBeVisible();
  await page.getByLabel('Email').fill(email);
  await page.locator('input[formControlName="password"]').fill(password);
  await page.getByRole('button', { name: 'Login' }).click();
}

export async function loginAsAdmin(page: Page): Promise<void> {
  const { email, password } = adminCredentials();
  await login(page, email, password);
  await expect(page).toHaveURL(/\/admin\/dashboard/);
  await expect(page.getByRole('heading', { name: 'Admin' })).toBeVisible();
}

export async function goToRecipes(page: Page): Promise<void> {
  await page.getByLabel('Main navigation').getByRole('link', { name: 'Recipes', exact: true }).click();
  await expect(page).toHaveURL(/\/recipes$/);
  await expect(page.getByRole('heading', { name: 'All recipes' })).toBeVisible();
}
