import { expect, test } from "@playwright/test";

test("primary navigation remains mounted and stable across public route transitions", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });

  const pageErrors: string[] = [];
  page.on("pageerror", error => pageErrors.push(error.message));

  await page.goto("/");
  const navigationShell = page.getByTestId("primary-navigation-shell");
  await expect(navigationShell).toBeVisible();
  await expect(page.locator("main").first()).toBeVisible();

  await page.evaluate(() => {
    const shell = document.querySelector('[data-testid="primary-navigation-shell"]');
    if (!shell) throw new Error("Persistent navigation shell was not mounted.");
    (window as Window & { __degameNavigationShell?: Element }).__degameNavigationShell = shell;
  });

  const transitions = [
    { label: "Live", url: /\/live(?:\?.*)?$/ },
    { label: "Schedule", url: /\/cinema\?view=schedule$/ },
    { label: "Originals", url: /\/cinema#catalogue$/ },
    { label: "Creators", url: /\/creators(?:\?.*)?$/ },
    { label: "Demos", url: /\/demos(?:\?.*)?$/ },
    { label: "Home", url: /\/$/ },
  ];

  for (const transition of transitions) {
    await navigationShell.getByRole("link", { name: transition.label, exact: true }).click();
    await expect(page).toHaveURL(transition.url);
    await expect(page.locator("main").first()).toBeVisible();
    await expect(navigationShell).toBeVisible();

    const sameNode = await page.evaluate(() => {
      const previous = (window as Window & { __degameNavigationShell?: Element }).__degameNavigationShell;
      return previous !== undefined
        && document.querySelector('[data-testid="primary-navigation-shell"]') === previous;
    });
    expect(sameNode, `Navigation shell remounted after selecting ${transition.label}.`).toBe(true);
  }

  expect(pageErrors, "Public route transitions must not throw browser errors.").toEqual([]);
});
