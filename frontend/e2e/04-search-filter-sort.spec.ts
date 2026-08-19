import { expect, test } from '@playwright/test';
import { goToRecipes, loginAsAdmin } from './helpers/auth';

test('E2E 4 — search, category filter, and price sort update the list', async ({ page }) => {
  await loginAsAdmin(page);
  await goToRecipes(page);
  await expect(page.locator('app-recipe-card').first()).toBeVisible({ timeout: 20_000 });

  const search = page.getByPlaceholder(/type 3 letters/i);
  await search.fill('piz');
  await expect(page.locator('app-recipe-card').first()).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('.recipe-card__name').first()).toContainText(/pizza/i);

  const pizzaTab = page.getByRole('tab', { name: /pizza/i });
  if (await pizzaTab.count()) {
    await pizzaTab.click();
    await expect(page.locator('.recipe-card__category').first()).toContainText(/pizza/i);
  }

  await page.getByRole('button', { name: 'Filters' }).click();
  await page.getByRole('button', { name: 'Price: high to low' }).click();
  await page.getByRole('button', { name: 'Show recipes' }).click();
  await expect(page.locator('app-recipe-card').first()).toBeVisible();

  const prices = await page.locator('.recipe-card__price').allInnerTexts();
  const numeric = prices
    .map((text) => Number(text.replace(/[^\d]/g, '')))
    .filter((value) => Number.isFinite(value) && value > 0);
  if (numeric.length >= 2) {
    expect(numeric[0]).toBeGreaterThanOrEqual(numeric[1]);
  }
});
