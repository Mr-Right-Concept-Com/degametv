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
