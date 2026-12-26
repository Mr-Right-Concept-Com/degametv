import { expect, test } from "@playwright/test";

const contentRows = [
  {
    id: "10000000-0000-4000-8000-000000000001",
    title: "Alpha Film",
    type: "movie",
    description: "A drama feature.",
    poster_url: null,
    genres: ["Drama"],
    release_date: "2026-12-01",
  },
  {
    id: "10000000-0000-4000-8000-000000000002",
    title: "Beta Series",
    type: "series",
    description: "A comedy series.",
    poster_url: null,
    genres: ["Comedy"],
    release_date: "2026-12-02",
  },
  {
    id: "10000000-0000-4000-8000-000000000003",
    title: "Gamma Replay",
    type: "movie",
    description: "An action replay.",
    poster_url: null,
    genres: ["Action"],
    release_date: "2026-12-03",
  },
];

const screeningRows = [
  {
    id: "20000000-0000-4000-8000-000000000003",
    content_id: contentRows[2].id,
    event_type: "live",
    lifecycle: "REPLAY_AVAILABLE",
    title: "Gamma Replay",
    slug: "gamma-replay",
    description: "An action replay.",
    poster_url: null,
    banner_url: null,
    screening_date: "2027-01-07T18:00:00.000Z",
    duration: 45,
    location_pricing: null,
    status: "published",
    star_rating: 4.2,
    age_rating: "PG",
  },
  {
    id: "20000000-0000-4000-8000-000000000002",
    content_id: contentRows[1].id,
    event_type: "live",
    lifecycle: "LIVE_OPEN",
    title: "Beta Live",
    slug: "beta-live",
    description: "A live comedy event.",
    poster_url: null,
    banner_url: null,
    screening_date: "2027-01-06T18:00:00.000Z",
    duration: 60,
    location_pricing: null,
    status: "published",
    star_rating: 4.5,
    age_rating: "PG-13",
  },
  {
    id: "20000000-0000-4000-8000-000000000001",
    content_id: contentRows[0].id,
    event_type: "screening",
    lifecycle: "SCHEDULED",
    title: "Alpha Premiere",
    slug: "alpha-premiere",
    description: "A drama premiere.",
    poster_url: null,
    banner_url: null,
    screening_date: "2027-01-05T18:00:00.000Z",
    duration: 90,
    location_pricing: null,
    status: "published",
    star_rating: 4.8,
    age_rating: "PG",
  },
];

test.describe("viewer discovery journey", () => {
  test.beforeEach(async ({ page }) => {
    await page.route("**/functions/v1/runtime-config", route => route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        features: [{ key: "cinema.catalogue", enabled: true }],
        geo: { countryCode: null, source: "test" },
        locale: "en",
        language: "en",
        timezone: "UTC",
        currency: "NGN",
        baseCurrency: "NGN",
        currencySymbol: "NGN",
        countryCurrency: null,
        countries: [],
        releases: [],
        generatedAt: "2026-12-26T00:00:00.000Z",
        cohortId: "e2e-cinema-discovery",
      }),
    }));

    await page.route("**/rest/v1/public_content_catalog**", route => route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(contentRows),
    }));

    await page.route("**/rest/v1/public_screenings_catalog**", route => route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(screeningRows),
    }));
  });

  test("viewer can search, filter lifecycle and genre, sort, and recover from no matches", async ({ page }) => {
    await page.goto("/cinema");
    await expect(page.getByRole("heading", { name: "A world of entertainment, all in one place." })).toBeVisible();

    const screeningCatalogue = page.getByTestId("screening-catalogue");
    const search = page.getByRole("textbox", { name: "Search films, premieres and live events" });
    await expect(search).toBeVisible();
    await expect(screeningCatalogue.getByRole("heading", { name: "Alpha Premiere" })).toBeVisible();
    await expect(screeningCatalogue.getByRole("heading", { name: "Beta Live" })).toBeVisible();

    await page.getByLabel("Category").selectOption({ label: "Drama" });
    await expect(screeningCatalogue.getByRole("heading", { name: "Alpha Premiere" })).toBeVisible();
    await expect(screeningCatalogue.getByRole("heading", { name: "Beta Live" })).toBeHidden();

    await page.getByLabel("Category").selectOption("all");
    await page.getByLabel("Event status").selectOption("upcoming");
    await expect(screeningCatalogue.getByRole("heading", { name: "Alpha Premiere" })).toBeVisible();
    await expect(screeningCatalogue.getByRole("heading", { name: "Beta Live" })).toBeHidden();

    await page.getByLabel("Event status").selectOption("live");
    await expect(screeningCatalogue.getByRole("heading", { name: "Beta Live" })).toBeVisible();
    await expect(screeningCatalogue.getByRole("heading", { name: "Alpha Premiere" })).toBeHidden();
    await expect(screeningCatalogue.getByRole("heading", { name: "Gamma Replay" })).toBeHidden();

    await page.getByLabel("Event status").selectOption("ended");
    await expect(screeningCatalogue.getByRole("heading", { name: "Gamma Replay" })).toBeVisible();
    await expect(screeningCatalogue.getByRole("heading", { name: "Beta Live" })).toBeHidden();

    await page.getByRole("link", { name: "All", exact: true }).click();
    await expect(page).toHaveURL(/\/cinema$/);
    await page.getByLabel("Event status").selectOption("all");
    await page.getByLabel("Sort catalogue").selectOption("title");

    const titles = await screeningCatalogue.locator("h2").allTextContents();
    const alphaIndex = titles.indexOf("Alpha Premiere");
    const betaIndex = titles.indexOf("Beta Live");
    const gammaIndex = titles.indexOf("Gamma Replay");
    expect(alphaIndex).toBeGreaterThanOrEqual(0);
    expect(alphaIndex).toBeLessThan(betaIndex);
    expect(betaIndex).toBeLessThan(gammaIndex);

    await search.fill("a query with no matching title");
    await expect(page.getByRole("heading", { name: "No matching events found" })).toBeVisible();
    await search.fill("");
    await expect(screeningCatalogue.getByRole("heading", { name: "Alpha Premiere" })).toBeVisible();
  });

  test("live discovery link excludes completed live replays", async ({ page }) => {
    await page.goto("/cinema");
    const screeningCatalogue = page.getByTestId("screening-catalogue");
    await page.getByRole("link", { name: "Live now & events", exact: true }).click();
    await expect(page).toHaveURL(/\/cinema\?type=live$/);
    await expect(screeningCatalogue.getByRole("heading", { name: "Beta Live" })).toBeVisible();
    await expect(screeningCatalogue.getByRole("heading", { name: "Gamma Replay" })).toBeHidden();
    await expect(screeningCatalogue.getByRole("heading", { name: "Alpha Premiere" })).toBeHidden();
  });
});
