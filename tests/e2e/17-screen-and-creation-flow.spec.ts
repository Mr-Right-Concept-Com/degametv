import { expect, test } from "@playwright/test";

const creatorEmail = process.env.DEGAMETV_E2E_CREATOR_EMAIL;
const creatorPassword = process.env.DEGAMETV_E2E_CREATOR_PASSWORD;

async function navigateForLayout(page: import("@playwright/test").Page, route: string) {
  const previousUrl = page.url();
  try {
    await page.goto(route, { waitUntil: "domcontentloaded" });
  } catch (error) {
    if (!String(error).includes("ERR_ABORTED")) throw error;
    await page.waitForLoadState("domcontentloaded").catch(() => undefined);
    if (page.url() === previousUrl) await page.goto(route, { waitUntil: "domcontentloaded" });
  }
}

const screenRoutes = [
  { screen: 1, route: "/" },
  { screen: 1, route: "/cinema" },
  { screen: 2, route: "/movie/e2e-reference" },
  { screen: 2, route: "/content/e2e-reference" },
  { screen: 2, route: "/production" },
  { screen: 3, route: "/buy/e2e-reference" },
  { screen: 3, route: "/payment/return" },
  { screen: 4, route: "/live/watch/00000000-0000-4000-8000-000000000103" },
  { screen: 5, route: "/creator/e2e-reference" },
  { screen: 6, route: "/studio/page" },
  { screen: 7, route: "/studio" },
  { screen: 8, route: "/studio/create" },
  { screen: 9, route: "/studio/screenings" },
  { screen: 10, route: "/studio/live" },
  { screen: 10, route: "/studio/live/destinations" },
  { screen: 10, route: "/studio/live/targets" },
  { screen: 11, route: "/studio/live/manage" },
  { screen: 11, route: "/studio/live/destinations" },
  { screen: 11, route: "/studio/live/targets" },
  { screen: 12, route: "/studio" },
  { screen: 13, route: "/studio/page" },
  { screen: 14, route: "/studio/team" },
  { screen: 15, route: "/studio/earnings" },
  { screen: 16, route: "/admin" },
  { screen: 16, route: "/admin/godmode" },
  { screen: 17, route: "/admin/filmmaker" },
  { screen: 17, route: "/admin/filmmaker-applications" },
  { screen: 17, route: "/admin/studio-applications" },
  { screen: 17, route: "/admin/godmode" },
];

test("17-screen route matrix renders or applies its intended access boundary without a client crash", async ({ page }) => {
  const browser = page.context().browser();
  expect(browser, "screen route acceptance requires a browser context").not.toBeNull();
  const errors: string[] = [];

  for (const item of screenRoutes) {
    const routeContext = await browser!.newContext();
    const routePage = await routeContext.newPage();
    routePage.on("pageerror", error => errors.push(item.route + ": " + error.message));
    const response = await routePage.goto(item.route, { waitUntil: "domcontentloaded" });
    expect(response, "screen " + item.screen + " route " + item.route + " returned no document").not.toBeNull();
    expect(response!.status(), "screen " + item.screen + " route " + item.route + " returned HTTP " + response!.status()).toBeLessThan(500);
    await expect(routePage.locator("body")).toBeVisible();
    await expect(routePage.locator("body")).not.toContainText(/Application error|Internal Server Error|Unhandled Runtime Error/i);
    await expect(routePage.locator("h1, h2, h3").first(), "screen " + item.screen + " route " + item.route + " must render a page heading or an access-boundary heading").toBeVisible();
    await expect(routePage.locator("html")).toHaveAttribute("data-degame-hydrated", "true");
    await routePage.waitForTimeout(150);
    await routeContext.close();
  }

  expect(errors, errors.join("\\n")).toEqual([]);
});

test("Home and cinema discovery switches between the full catalogue and live events", async ({ page }) => {
  await page.route("**/functions/v1/runtime-config*", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      webAppUrl: null,
      geo: { countryCode: "NG", source: "test" },
      locale: "en-NG",
      language: "en",
      timezone: "Africa/Lagos",
      currency: "NGN",
      baseCurrency: "NGN",
      currencySymbol: "₦",
      countryCurrency: null,
      countries: [],
      features: [{ key: "cinema.catalogue", enabled: true }],
      releases: [],
      generatedAt: "2026-12-26T00:00:00.000Z",
      cohortId: "e2e-cinema-discovery",
    }),
  }));
  await page.route("**/rest/v1/public_content_catalog*", route => route.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
  await page.route("**/rest/v1/public_screenings_catalog*", route => route.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
  await page.goto("/cinema", { waitUntil: "domcontentloaded" });

  const browse = page.locator('[aria-label="Browse cinema"]');
  const catalogueHeading = page.getByRole("heading", { name: "Explore content" });
  await expect(browse.getByRole("link", { name: "All" })).toHaveAttribute("aria-current", "page");
  await expect(catalogueHeading).toBeVisible();

  await browse.getByRole("link", { name: "Live now & events" }).click();
  await expect(page).toHaveURL(/\/cinema\?type=live$/);
  await expect(browse.getByRole("link", { name: "Live now & events" })).toHaveAttribute("aria-current", "page");
  await expect(catalogueHeading).toHaveCount(0);

  await browse.getByRole("link", { name: "All" }).click();
  await expect(page).toHaveURL(/\/cinema$/);
  await expect(browse.getByRole("link", { name: "All" })).toHaveAttribute("aria-current", "page");
  await expect(catalogueHeading).toBeVisible();
});

test("Event detail distinguishes catalogue failure from an unavailable title and recovers on retry", async ({ page }) => {
  let contentRequests = 0;
  await page.route("**/functions/v1/runtime-config*", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      webAppUrl: null,
      geo: { countryCode: "NG", source: "test" },
      locale: "en-NG",
      language: "en",
      timezone: "Africa/Lagos",
      currency: "NGN",
      baseCurrency: "NGN",
      currencySymbol: "₦",
      countryCurrency: null,
      countries: [],
      features: [{ key: "cinema.catalogue", enabled: true }],
      releases: [],
      generatedAt: "2026-12-26T00:00:00.000Z",
      cohortId: "e2e-content-recovery",
    }),
  }));
  await page.route("**/rest/v1/public_content_catalog*", route => {
    contentRequests += 1;
    if (contentRequests === 1) return route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ message: "Temporary catalogue failure" }) });
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify([{
        id: "e2e-reference",
        title: "E2E Fixture Film",
        description: "A deterministic UI-only recovery fixture.",
        type: "film",
        poster_url: null,
        trailer_url: null,
        duration: 90,
        release_date: "2026-12-01",
        genres: [],
      }]),
    });
  });
  await page.route("**/rest/v1/public_screenings_catalog*", route => route.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
  await page.goto("/content/e2e-reference", { waitUntil: "domcontentloaded" });

  await expect(page.getByRole("heading", { name: "This title could not be loaded" })).toBeVisible();
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("heading", { name: "E2E Fixture Film" })).toBeVisible();
  expect(contentRequests).toBe(2);
});

test("Ticket checkout remains safely unavailable when no payment provider is enabled", async ({ page }) => {
  let paymentAttempts = 0;
  await page.route("**/functions/v1/runtime-config*", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      webAppUrl: null,
      geo: { countryCode: "NG", source: "test" },
      locale: "en-NG",
      language: "en",
      timezone: "Africa/Lagos",
      currency: "NGN",
      baseCurrency: "NGN",
      currencySymbol: "₦",
      countryCurrency: null,
      countries: [{ country_code: "NG", currency_code: "NGN", timezone_name: "Africa/Lagos", metadata: { country_name: "Nigeria" } }],
      features: [{ key: "cinema.ticketing", enabled: true }],
      releases: [],
      generatedAt: "2026-12-26T00:00:00.000Z",
      cohortId: "e2e-payment-disabled",
    }),
  }));
  await page.route("**/rest/v1/public_screenings_catalog*", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify([{
      id: "00000000-0000-4000-8000-000000000111",
      title: "E2E Ticket Fixture",
      slug: "e2e-reference",
      description: "A deterministic ticket checkout fixture.",
      poster_url: null,
      banner_url: null,
      screening_date: "2026-12-31T19:00:00.000Z",
      duration: 90,
      location_pricing: { nigeria: 1200, international: 10, base: 1200, currency: "NGN" },
      base_price: 1200,
      base_currency: "NGN",
      replay_base_price: null,
      status: "published",
      event_type: "screening",
      access_model: "TICKETED",
      lifecycle: "scheduled",
      live_price_ngn: null,
      live_price_usd: null,
      replay_price_ngn: null,
      replay_price_usd: null,
      replay_access_model: null,
      refund_policy: null,
    }]),
  }));
  await page.route("**/functions/v1/list-payment-methods*", route => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ methods: [] }) }));
  await page.route("**/functions/v1/process-payment*", route => {
    paymentAttempts += 1;
    return route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ error: "Payment must remain disabled in this acceptance test." }) });
  });
  await page.goto("/buy/e2e-reference", { waitUntil: "domcontentloaded" });

  await expect(page.getByRole("heading", { name: "Where are you watching from?" })).toBeVisible();
  await page.getByLabel("Your country or territory").selectOption("NG");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Email Address").fill("ticket-acceptance@example.invalid");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Choose Payment Method" })).toBeVisible();
  await expect(page.getByText("No payment provider is currently enabled for this currency and region.")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Pay / })).toBeDisabled();
  expect(paymentAttempts).toBe(0);
});

test("Live viewer requires a signed-in ticket holder and never requests playback for a guest", async ({ page }) => {
  let playbackAuthorizations = 0;
  await page.route("**/functions/v1/runtime-config*", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      webAppUrl: null,
      geo: { countryCode: "NG", source: "test" },
      locale: "en-NG",
      language: "en",
      timezone: "Africa/Lagos",
      currency: "NGN",
      baseCurrency: "NGN",
      currencySymbol: "₦",
      countryCurrency: null,
      countries: [],
      features: [{ key: "cinema.live_playback", enabled: true }],
      releases: [],
      generatedAt: "2026-12-26T00:00:00.000Z",
      cohortId: "e2e-live-viewer-guest",
    }),
  }));
  await page.route("**/auth/v1/user*", route => route.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ message: "Invalid token" }) }));
  await page.route("**/rest/v1/live_streams*", route => route.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
  await page.route("**/functions/v1/authorize-live-playback*", route => {
    playbackAuthorizations += 1;
    return route.fulfill({ status: 403, contentType: "application/json", body: JSON.stringify({ code: "PASS_REQUIRED" }) });
  });
  await page.goto("/live/watch/00000000-0000-4000-8000-000000000103", { waitUntil: "domcontentloaded" });

  await expect(page.getByText("Sign in to access your purchased event.")).toBeVisible();
  await page.getByRole("button", { name: "Retry secure playback" }).click();
  await expect(page.getByText("Sign in to access your purchased event.")).toBeVisible();
  expect(playbackAuthorizations).toBe(0);
});

test("Public creator Page loads its canonical identity and sends signed-out followers to sign-in", async ({ page }) => {
  await page.route("**/functions/v1/runtime-config*", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      webAppUrl: null,
      geo: { countryCode: "NG", source: "test" },
      locale: "en-NG",
      language: "en",
      timezone: "Africa/Lagos",
      currency: "NGN",
      baseCurrency: "NGN",
      currencySymbol: "₦",
      countryCurrency: null,
      countries: [],
      features: [],
      releases: [],
      generatedAt: "2026-12-26T00:00:00.000Z",
      cohortId: "e2e-creator-page",
    }),
  }));
  await page.route("**/rest/v1/pages?**", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      id: "00000000-0000-4000-8000-000000000121",
      handle: "e2e-reference",
      display_name: "E2E Creator Page",
      page_type: "creator",
      description: "A deterministic public Page identity fixture.",
      logo_url: null,
      cover_url: null,
      verification: "verified",
    }),
  }));
  await page.route("**/rest/v1/public_content_catalog*", route => route.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
  await page.route("**/rest/v1/page_storefronts*", route => route.fulfill({ status: 200, contentType: "application/json", body: "null" }));
  await page.goto("/creator/e2e-reference", { waitUntil: "domcontentloaded" });

  await expect(page.getByRole("heading", { name: "E2E Creator Page" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Published content" })).toBeVisible();
  const signIn = page.getByRole("link", { name: "Sign in to follow" });
  await expect(signIn).toBeVisible();
  await signIn.click();
  await expect(page).toHaveURL(/\/auth\?next=%2Fcreator%2Fe2e-reference$/);
});

test("Creator Studio and God Mode routes enforce signed-out access boundaries", async ({ page }) => {
  const browser = page.context().browser();
  expect(browser, "access-boundary acceptance requires a browser context").not.toBeNull();
  const protectedRoutes = [
    "/studio", "/studio/page", "/studio/create", "/studio/screenings", "/studio/live",
    "/studio/live/manage", "/studio/live/destinations", "/studio/live/targets", "/studio/team", "/studio/earnings",
    "/admin", "/admin/godmode", "/admin/filmmaker", "/admin/filmmaker-applications", "/admin/studio-applications",
  ];

  for (const route of protectedRoutes) {
    const context = await browser!.newContext();
    const protectedPage = await context.newPage();
    await protectedPage.goto(route, { waitUntil: "domcontentloaded" });
    await expect(protectedPage).toHaveURL(/\/auth(?:\?|$)/);
    await expect(protectedPage.getByRole("heading", { name: "Welcome back" })).toBeVisible();
    if (route.startsWith("/studio")) {
      expect(new URL(protectedPage.url()).searchParams.get("redirect")).toBe(route);
    }
    await context.close();
  }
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
      await navigateForLayout(page, item.route);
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
