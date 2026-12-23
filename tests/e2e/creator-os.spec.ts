import { createHmac } from 'node:crypto';
import { expect, test } from 'playwright/test';

const creatorEmail = process.env.DEGAMETV_E2E_CREATOR_EMAIL;
const creatorPassword = process.env.DEGAMETV_E2E_CREATOR_PASSWORD;
const supabaseUrl = process.env.DEGAMETV_E2E_SUPABASE_URL;
const webhookSecret = process.env.DEGAMETV_E2E_WEBHOOK_SECRET;
const providerReference = process.env.DEGAMETV_E2E_PROVIDER_REFERENCE;
const signatureHeader = process.env.DEGAMETV_E2E_SIGNATURE_HEADER || 'x-provider-signature';
const signatureAlgorithm = (process.env.DEGAMETV_E2E_SIGNATURE_ALGORITHM || 'SHA-512').toUpperCase();
const hashAlgorithm = signatureAlgorithm === 'SHA-256' ? 'sha256' : 'sha512';

test('public sign-in route renders', async ({ page }) => {
  test.skip(
    !process.env.VITE_SUPABASE_URL ||
      !(process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY),
    'Configure the public Supabase URL and publishable key to run the sign-in browser test.',
  );
  await page.goto('/auth');
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
  await expect(page.locator('#email')).toBeVisible();
  await expect(page.locator('#password')).toBeVisible();
});

test('signup records legal acceptance and waits for email verification', async ({ page }) => {
  test.skip(
    !process.env.VITE_SUPABASE_URL ||
      !(process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY),
    'Configure the public Supabase URL and publishab¶»§q«^