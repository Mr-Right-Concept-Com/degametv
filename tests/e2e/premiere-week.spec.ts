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

test('legacy creator application routes converge on the protected canonical onboarding route', async ({ page }) => {
  for (const legacyPath of ['/apply-filmmaker', '/filmmaker']) {
    await page.goto(legacyPath);
    await expect(page).toHaveURL(/\/auth(?:\?|$)/);
  }
});

test('studio routes require an authenticated approved creator session', async ({ page }) => {
  await page.goto('/studio');
  await expect(page).toHaveURL(/\/auth(?:\?|$)/);
});
