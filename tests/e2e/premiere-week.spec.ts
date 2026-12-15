import { expect, test } from '@playwright/test';

test('home page presents the Premiere Night weekly schedule', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Premieres this week' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Premieres this week' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Full schedule/i }).first()).toBeVisible();
});

test('weekly premiere schedule remains accessible on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('region', { name: 'Premieres this week' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Full schedule/i }).last()).toBeVisible();
});
