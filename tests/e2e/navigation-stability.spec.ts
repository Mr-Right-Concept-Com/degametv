import { expect, test } from "@playwright/test";

test("primary navigation remains mounted and stable across public route transitions", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("/");
  await page.waitForFunction(() => document.documentElement.dataset.degameHydrated === "true");
  const navigation = page.getByTestId("desktop-primary-navigation");
  await expect(navigation).toBeVisible();
  await page.evaluate(() => {
    (window as Window & { __degameNavigationNode?: Element | null }).__degameNavigationNode =
      document.querySelector('[data-testid="desktop-primary-navigation"]');
  });

  const transitions = [
    { label: "Live", url: /\/cinema\?type=live/ },
    { label: "Schedule", url: /\/cinema\?view=schedule/ },
    { label: "Creators", url: /\/producers(?:\?|$)/ },
    { label: "Demos", url: /\/demos(?:\?|$)/ },
    { label: "Home", url: /\/$/ },
  ];

  for (const transition of transitions) {
    await navigation.getByRole("link", { name: transition.label, exact: true }).click();
    await expect(page).toHaveURL(transition.url);
    await expect(page.locator("main").first()).toBeVisible();
    await expect(navigation).toBeVisible();
    const sameNode = await page.evaluate(() =>
      document.querySelector('[data-testid="desktop-primary-navigation"]') ===
      (window as Window & { __degameNavigationNode?: Element | null }).__degameNavigationNode,
    );
    expe¶»§q«^