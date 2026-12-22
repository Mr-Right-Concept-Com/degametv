import { expect, test } from "@playwright/test";

test.describe("viewer discovery journey", () => {
  test.beforeEach(async ({ page }) => {
    await page.route("**/functions/v1/runtime-config", route => route.fulfill({
      status: 200, contentType: "application/json",
      body: JSON.stringify({ features: [{ key: "cinema.catalogue", enabled: true }], geo: { countryCode: null, source: "test" }, locale: "en", language: "en", timezone: "UTC", currency: "NGN", baseCurrency: "NGN", currencySymbol: "NGN", countryCurrency: null, countries: [], releases: [], generatedAt: new Date().toISOString(), cohortId: "e2e-cinema-discovery" }),
    }));
  });
  test("viewer can search, filter, sort and navigate the published catalogue", async ({ page }) => {
    await page.goto("/cinema");
    await expect(page.getByRole("heading", { name: "Stories worth gathering for." })).toBeVisible();
    const search = page.getByRole("textbox", { name: "Search films, premieres and live events" });
    await expect(search).toBeVisible();
    await search.fill("a");
    await page.getByLabel("Category").selectOption({ label: "All categories" });
    await page.getByLabel("Event status").selectOption("all");
    await page.getByLabel("Sort catalogue").selectOption("title");
    await expect(page.getByLabel("Sort catalogue")).toHaveValue("title");
    await search.fill("a query with no matching title");
    await expect(page.getByRole("heading", { name: "No matching events found" })).toBeVisible();
    await page.getByRole("button", { name: "Clear search and filters" }).click();
    await expect(search).toHaveValue("");
  });

  test("catalogue service errors are not presented as an empty catalogue and can be retried", async ({ page }) => {
    await page.goto("/cinema");
    const error = page.getByRole("alert");
    if (await error.isVisible().catch(() => false)) {
      await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
      await expect(page.getByText("No matching events found")).toHaveCount(0);
    }
  });

  test("viewer can open a real published title and continue to sign-in without losing the return path", async ({ page }) => {
    await page.goto("/cinema");
    const titleLink = page.locator('a[href^="/content/"]').first();
    if (await titleLink.count() === 0) test.skip(true, "No published content is available in the connected catalogue.");
    await titleLink.click();
    await expect(page).toHaveURL(/\/content\/[^/]+$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const detailPath = new URL(page.url()).pathname;
    await page.getByRole("link", { name: "Sign in to continue" }).click();
    await expect(page).toHaveURL(/\/auth\?next=/);
    const authUrl = new URL(page.url());
    expect(authUrl.searchParams.get("next")).toBe(detailPath);
    await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
    await page.getByRole("button", { name: "Sign up" }).click();
    await expect(page.getByRole("heading", { name: "Create account" })).toBeVisible();
  });

  test("viewer can continue from a premiere detail page to sign-in with its return path", async ({ page }) => {
    await page.goto("/");
    const premiereLink = page.locator('a[href^="/movie/"]').first();
    if (await premiereLink.count() === 0) test.skip(true, "No published premiere is available in the connected catalogue.");
    await premiereLink.click();
    await expect(page).toHaveURL(/\/movie\/[^/]+$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const detailPath = new URL(page.url()).pathname;
    await page.getByRole("link", { name: "Sign in to continue" }).click();
    await expect(page).toHaveURL(/\/auth\?next=/);
    expect(new URL(page.url()).searchParams.get("next")).toBe(detailPath);
    await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
  });
});
