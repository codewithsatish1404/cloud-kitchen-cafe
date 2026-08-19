import { expect, test } from '@playwright/test';
import { goToRecipes, loginAsAdmin } from './helpers/auth';

test('E2E 3 — browse recipes and open details', async ({ page }) => {
  await loginAsAdmin(page);
  await goToRecipes(page);

  const card = page.locator('app-recipe-card').first();
  await expect(card).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(/\d+ recipes?/)).toBeVisible();

  const name = (await card.locator('.recipe-card__name').innerText()).trim();
  await card.getByRole('link', { name: 'View recipe' }).click();

  await expect(page).toHaveURL(/\/recipes\/[a-f0-9]{24}/i);
  await expect(page.getByRole('heading', { name })).toBeVisible();
  await expect(page.getByText('Prep', { exact: true })).toBeVisible();
});
