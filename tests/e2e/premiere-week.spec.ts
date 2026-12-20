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


test('home discovery reports catalogue failure instead of a false empty state', async ({ page }) => {
  await page.route('**/rest/v1/public_screenings_catalog**', route => route.fulfill({
    status: 503,
    contentType: 'application/json',
    body: JSON.stringify({ message: 'Temporary catalogue outage' }),
  }));

  await page.goto('/');
  await expect(page.getByRole('alert').filter({ hasText: 'Featured experiences are unavailable.' })).toBeVisible();
  await expect(page.getByText('Live events could not be verified.')).toBeVisible();
  await expect(page.getByText('The premiere schedule could not be verified.')).toBeVisible();
  await expect(page.getByText('No events are live right now.')).toHaveCount(0);
  await expect(page.getByText('No premieres scheduled for the next seven days.')).toHaveCount(0);
  await expect(page.getByText('No upcoming screenings available yet')).toHaveCount(0);
});
