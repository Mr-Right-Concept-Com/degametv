import { expect, test, type Page } from "@playwright/test";

const viewerEmail = process.env.DEGAMETV_E2E_VIEWER_EMAIL ?? process.env.E2E_VIEWER_EMAIL;
const viewerPassword = process.env.DEGAMETV_E2E_VIEWER_PASSWORD ?? process.env.E2E_VIEWER_PASSWORD;
const creatorEmail = process.env.DEGAMETV_E2E_CREATOR_EMAIL ?? process.env.E2E_CREATOR_EMAIL;
const creatorPassword = process.env.DEGAMETV_E2E_CREATOR_PASSWORD ?? process.env.E2E_CREATOR_PASSWORD;
const adminEmail = process.env.DEGAMETV_E2E_ADMIN_EMAIL ?? process.env.E2E_ADMIN_EMAIL;
const adminPassword = process.env.DEGAMETV_E2E_ADMIN_PASSWORD ?? process.env.E2E_ADMIN_PASSWORD;

async function signIn(page: Page, email: string, password: string) {
  await page.goto("/auth");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);
  await page.getByRole("button", { name: "Sign In", exact: true }).click();
  await expect(page).not.toHaveURL(/\/auth(?:\?|$)/, { timeout: 30_000 });
}

test("authenticated viewer navigation preserves deep links, query state and browser history", async ({ page }) => {
  test.skip(!viewerEmail || !viewerPassword, "Dedicated viewer E2E credentials are required.");
  await signIn(page, viewerEmail!, viewerPassword!);

  await page.goto("/dashboard?tab=tickets");
  await expect(page).toHaveURL(/\/dashboard\?tab=tickets/);
  await expect(page.locator("main")).toBeVisible();
  await page.goto("/tickets");
  await expect(page).toHaveURL(/\/dashboard\?tab=tickets/);
  await expect(page.locator("main")).toBeVisible();

  await page.goto("/cinema?view=schedule&type=live");
  await expect(page).toHaveURL(/\/cinema\?view=schedule&type=live/);
  await page.goBack();
  await expect(page).toHaveURL(/\/dashboard\?tab=tickets/);
  await page.goForward();
  await expect(page).toHaveURL(/\/cinema\?view=schedule&type=live/);
});

test("approved creator can navigate native Studio file routes", async ({ page }) => {
  test.skip(!creatorEmail || !creatorPassword, "Dedicated approved-creator E2E credentials are required.");
  await signIn(page, creatorEmail!, creatorPassword!);

  await page.goto("/studio");
  await expect(page).toHaveURL(/\/studio\/?$/);
  await expect(page.getByRole("heading", { name: "Creator Studio" })).toBeVisible();

  await page.goto("/studio/page");
  await expect(page).toHaveURL(/\/studio\/page$/);
  await expect(page.getByRole("heading", { name: "Your Page workspace" })).toBeVisible();

  await page.goto("/studio/create");
  await expect(page).toHaveURL(/\/studio\/create$/);
  await expect(page.locator("main")).toBeVisible();
  await page.goto("/studio/screenings");
  await expect(page).toHaveURL(/\/studio\/screenings$/);
  await expect(page.locator("main")).toBeVisible();
  await page.goto("/studio/live/manage");
  await expect(page).toHaveURL(/\/studio\/live\/manage$/);
  await expect(page.locator("main")).toBeVisible();
  await page.goto("/studio/team");
  await expect(page).toHaveURL(/\/studio\/team$/);
  await expect(page.locator("main")).toBeVisible();
  await page.goto("/studio/earnings");
  await expect(page).toHaveURL(/\/studio\/earnings$/);
  await expect(page.locator("main")).toBeVisible();
});

test("platform administrator can navigate protected admin file routes", async ({ page }) => {
  test.skip(!adminEmail || !adminPassword, "Dedicated platform-admin E2E credentials are required.");
  await signIn(page, adminEmail!, adminPassword!);

  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/?$/);
  await expect(page.locator("aside")).toBeVisible();

  await page.goto("/admin/godmode");
  await expect(page).toHaveURL(/\/admin\/godmode$/);
  await expect(page.locator("main")).toBeVisible();

  for (const path of ["/admin/users", "/admin/screenings", "/admin/tickets", "/admin/analytics", "/admin/filmmaker-applications", "/admin/studio-applications"]) {
    await page.goto(path);
    await expect(page).not.toHaveURL(/\/auth(?:\?|$)/);
    await expect(page.locator("main")).toBeVisible();
  }
});


test("anonymous access to viewer, creator and admin workspaces remains protected", async ({ page }) => {
  test.skip(!process.env.DEGAMETV_E2E_BASE_URL, "Run auth-guard E2E against a configured Supabase-backed test deployment.");
  for (const path of ["/dashboard", "/studio", "/admin", "/admin/analytics"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/auth(?:\?|$)/);
  }
});

test("public TanStack navigation preserves search state across browser history", async ({ page }) => {
  await page.goto("/cinema?view=schedule&type=live");
  await expect(page).toHaveURL(/\/cinema\?view=schedule&type=live/);
  await page.goto("/contact");
  await expect(page).toHaveURL(/\/contact$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/cinema\?view=schedule&type=live/);
});
