import type { Page } from "@playwright/test";

/**
 * Isolated demo catalogue data for browser acceptance tests.
 * These fixtures are intercepted at the browser boundary and are NEVER inserted
 * into the connected DeGame database or exposed by production code.
 */
const DEMO_SCREENING_IDS = {
  premiere: "11111111-1111-4111-8111-111111111111",
  concert: "22222222-2222-4222-8222-222222222222",
  sports: "33333333-3333-4333-8333-333333333333",
  community: "44444444-4444-4444-8444-444444444444",
  live: "55555555-5555-4555-8555-555555555555",
} as const;

export function demoScreenings(now = Date.now()) {
  const starts = (hours: number) => new Date(now + hours * 60 * 60 * 1000).toISOString();
  const common = {
    description: "Clearly labelled DeGame automated acceptance fixture.",
    poster_url: null,
    banner_url: null,
    duration: 90,
    status: "published",
    location_pricing: { nigeria: 2500, currency: "NGN" },
  };
  return [
    { ...common, id: DEMO_SCREENING_IDS.premiere, title: "[DEMO] The Last Premiere", slug: "demo-last-premiere", screening_date: starts(24), lifecycle: "upcoming", event_type: "premiere" },
    { ...common, id: DEMO_SCREENING_IDS.concert, title: "[DEMO] Afrobeats Live", slug: "demo-afrobeats-live", screening_date: starts(48), lifecycle: "upcoming", event_type: "concert" },
    { ...common, id: DEMO_SCREENING_IDS.sports, title: "[DEMO] Continental Finals", slug: "demo-continental-finals", screening_date: starts(72), lifecycle: "upcoming", event_type: "sports" },
    { ...common, id: DEMO_SCREENING_IDS.community, title: "[DEMO] Community Night", slug: "demo-community-night", screening_date: starts(96), lifecycle: "upcoming", event_type: "community" },
    { ...common, id: DEMO_SCREENING_IDS.live, title: "[DEMO] Creator Live Room", slug: "demo-creator-live-room", screening_date: starts(-1), lifecycle: "live", event_type: "creator_live" },
  ];
}

export async function installDemoCatalogue(page: Page) {
  await page.route("**/functions/v1/runtime-config", route => route.fulfill({
    status: 200, contentType: "application/json",
    body: JSON.stringify({ features: [{ key: "cinema.catalogue", enabled: true }, { key: "cinema.ticketing", enabled: true }], geo: { countryCode: null, source: "test" }, locale: "en", language: "en", timezone: "UTC", currency: "NGN", baseCurrency: "NGN", currencySymbol: "NGN", countryCurrency: null, countries: [], releases: [], generatedAt: new Date().toISOString(), cohortId: "e2e-demo-catalogue" }),
  }));
  await page.route("**/rest/v1/public_screenings_catalog**", async (route) => {
    const url = new URL(route.request().url());
    const slug = url.searchParams.get("slug")?.replace(/^eq\./, "");
    const rows = demoScreenings();
    const selected = slug ? rows.filter((row) => row.slug === slug) : rows;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*" },
      body: JSON.stringify(selected),
    });
  });
}
