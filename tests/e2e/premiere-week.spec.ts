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

test('studio routes send non-approved viewers to sign-in or creator onboarding', async ({ page }) => {
  await page.goto('/studio');
  await expect(page).toHaveURL(/\/(?:auth|creator\/onboarding)(?:\?|$)/);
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


test('confirmed checkout keeps receipt delivery pending until the email provider succeeds', async ({ page }) => {
  let attempts = 0;
  await page.route('**/functions/v1/payment-status', async route => {
    attempts += 1;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        status: 'paid',
        email: 'viewer@example.invalid',
        emailSent: attempts > 1,
      }),
    });
  });

  await page.goto('/payment/return?reference=DTV_aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa');
  await expect(page.getByText('Payment is confirmed. Ticket email delivery is retrying; keep this reference.')).toBeVisible();
  await expect(page.getByText('Your screening ticket and receipt have been sent to your email.')).toBeVisible({ timeout: 10000 });
  expect(attempts).toBeGreaterThanOrEqual(2);
});

test('live-room recovery points to the canonical My Tickets tab', async ({ page }) => {
  await page.route('**/functions/v1/runtime-config', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ features: [{ key: 'cinema.live_playback', enabled: true }], geo: { countryCode: null, source: 'test' }, locale: 'en', language: 'en', timezone: 'UTC', currency: 'NGN', baseCurrency: 'NGN', currencySymbol: '₦', countryCurrency: null, countries: [], releases: [], generatedAt: new Date().toISOString(), cohortId: 'e2e-live-room' }) }));
  await page.route('**/functions/v1/authorize-live-playback', route => route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ code: 'PASS_REQUIRED', error: 'A valid event pass is required.' }) }));
  await page.goto('/live/watch/00000000-0000-4000-8000-000000000103');
  await expect(page.getByRole('link', { name: 'Return to My Tickets' })).toHaveAttribute('href', '/dashboard?tab=tickets');
});
