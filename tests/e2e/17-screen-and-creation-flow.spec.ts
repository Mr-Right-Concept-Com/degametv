import { expect, test } from "@playwright/test";

const creatorEmail = process.env.DEGAMETV_E2E_CREATOR_EMAIL;
const creatorPassword = process.env.DEGAMETV_E2E_CREATOR_PASSWORD;

const screenRoutes = [
  { screen: 1, route: "/" },
  { screen: 1, route: "/cinema" },
  { screen: 2, route: "/movie/e2e-reference" },
  { screen: 2, route: "/content/e2e-reference" },
  { screen: 3, route: "/buy/e2e-reference" },
  { screen: 3, route: "/payment/return" },
  { screen: 4, route: "/live/watch/00000000-0000-4000-8000-000000000103" },
  { screen: 5, route: "/creator/e2e-reference" },
  { screen: 6, route: "/studio/page" },
  { screen: 7, route: "/studio" },
  { screen: 8, route: "/studio/create" },
  { screen: 9, route: "/studio/screenings" },
  { screen: 10, route: "/studio/live" },
  { screen: 11, route: "/studio/live/manage" },
  { screen: 12, route: "/studio" },
  { screen: 13, route: "/studio/page" },
  { screen: 14, route: "/studio/team" },
  { screen: 15, route: "/studio/earnings" },
  { screen: 16, route: "/admin" },
  { screen: 17, route: "/admin/godmode" },
];

test("17-screen route matrix renders or applies its intended access boundary without a client crash", async ({ page }) => {
  const errors: string[] = [];
  let activeRoute = "";
  page.on("pageerror", error => errors.push(`${activeRoute}: ${error.message}`));

  for (const item of screenRoutes) {
    activeRoute = item.route;
    const response = await page.goto(item.route, { waitUntil: "domcontentloaded" });
    expect(response, `screen ${item.screen} route ${item.route} returned no document`).not.toBeNull();
    expect(response!.status(), `screen ${item.screen} route ${item.route} returned HTTP ${response!.status()}`).toBeLessThan(500);
    await expect(page.locator("body")).toBeVisible();
    await expect(page.locator("body")).not.toContainText(/Application error|Internal Server Error|Unhandled Runtime Error/i);
    await page.evaluate(() => new Promise<void>(resolve => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    }));
    await page.waitForTimeout(100);
  }

  expect(errors, errors.join("\\n")).toEqual([]);
});

test("17-screen routes remain horizontally contained at mobile, tablet and desktop widths", async ({ page }) => {
  const viewports = [
    { name: "mobile", width: 375, height: 812 },
    { name: "tablet", width: 768, height: 1024 },
    { name: "desktop", width: 1440, height: 900 },
  ];

  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });

    for (const item of screenRoutes) {
      await page.goto(item.route, { waitUntil: "domcontentloaded" });
      await expect(page.locator("body")).toBeVisible();
      await page.evaluate(
        () => new Promise<void>(resolve => {
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
        }),
      );

      const dimensions = await page.evaluate(() => ({
        viewportWidth: document.documentElement.clientWidth,
        documentWidth: Math.max(
          document.documentElement.scrollWidth,
          document.body.scrollWidth,
        ),
      }));

      expect(
        dimensions.documentWidth,
        `screen ${item.screen} route ${item.route} overflows at ${viewport.name} width ${viewport.width}: ${JSON.stringify(dimensions)}`,
      ).toBeLessThanOrEqual(dimensions.viewportWidth + 1);
    }
  }
});

test("canonical Create workspace keeps content and live-event creation in one route", async ({ page }) => {
  test.skip(!creatorEmail || !creatorPassword, "A dedicated approved creator test identity is required.");

  await page.goto("/auth");
  await page.locator("#email").fill(creatorEmail!);
  await page.locator("#password").fill(creatorPassword!);
  await page.getByRole("button", { name: "Sign In", exact: true }).click();
  await page.goto("/studio/create");

  await expect(page.getByRole("heading", { name: "Create" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Create content" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Go live" })).toBeVisible();

  await page.getByRole("tab", { name: "Go live" }).click();
  await expect(page).toHaveURL(/flow=live/);
  await expect(page.getByLabel("Event title")).toBeVisible();
  await expect(page.getByText("Continue to event setup")).toBeVisible();

  await page.getByRole("tab", { name: "Create content" }).click();
  await expect(page).not.toHaveURL(/flow=live/);
  await expect(page.getByLabel(/Title/)).toBeVisible();
});
