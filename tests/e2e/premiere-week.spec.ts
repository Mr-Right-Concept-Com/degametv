import { expect, test } from '@playwright/test';

test('home page presents the Premiere Night weekly schedule', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Premieres this week' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Premieres this week' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Full schedule/i }).first()).toBeVisible();
});
