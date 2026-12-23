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
    awai¶»§q«^