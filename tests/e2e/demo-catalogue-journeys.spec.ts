import { expect, test } from "@playwright/test";
import { installDemoCatalogue } from "../fixtures/demo-catalogue";

test("demo catalogue covers premiere, concert, sports, community and live event discovery", async ({ page }) => {
  await installDemoCatalogue(page);
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "Premieres this week" })).toBeVisible();
  await expect(page.getByText("[DEMO] The Last Premiere").first()).toBeVisible();
  await expect(page.getByText("[DEMO] Afrobeats Live").first()).toBeVisible();
  await expect(page.getByText("[DEMO] Continental Finals").first()).toBeVisible();
  await expect(page.getByText("[DEMO] Community Night").first()).toBeVisible();
  await expect(page.getByText("[DEMO] Creator Live Room").first()).toBeVisible();
});

test("viewer can move from a demo premiere listing into its checkout details without a payment claim", async ({ page }) => {
  await installDemoCatalogue(page);
  await page.route("**/functions/v1/list-payment-methods", (route) =>
    route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "No demo payment provider is enabled." }) }),
  );

  await page.goto("/");
  const ticketLink = page.getByRole("link", { name: "Get ticket" }).first();
  await expect(ticketLink).toBeVisible();
  await ticketLink.click();

  await expect(page).toHaveURL(/\/buy\/demo-/);
  await expect(page.getByText(/\[DEMO\]/).first()).toBeVisible();
  await expect(page.getByText(/Payment confirmed|ticket is ready/i)).toHaveCount(0);
});


test('payment return offers a receipt retry when email delivery is not confirmed', async ({ page }) => {
  let paymentStatusCalls = 0;
  await page.route('**/functions/v1/payment-status', async (route) => {
    paymentStatusCalls += 1;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        status: 'paid',
        email: 'viewer@example.invalid',
        emailSent: false,
        delivery: 'email',
      }),
    });
  });

  await page.goto('/payment/return?reference=DTV_ABCDEFGHIJKLMNOPQRSTUVWXYZ');
  const retry = page.getByRole('button', { name: 'Retry receipt email' });
  await expect(retry).toBeVisible();
  await retry.click();
  await expect.poll(() => paymentStatusCalls).toBeGreaterThan(1);
  await expect(page.getByRole('alert')).toHaveCount(0);
});
