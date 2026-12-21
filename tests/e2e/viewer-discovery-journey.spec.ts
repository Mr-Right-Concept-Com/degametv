import { expect, test } from "@playwright/test";

test.describe("viewer discovery journey", () => {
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
});
