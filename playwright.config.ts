import { defineConfig, devices } from "playwright/test";

const baseURL = process.env.DEGAMETV_E2E_BASE_URL || "http://127.0.0.1:4173";
const externalBaseURL = Boolean(process.env.DEGAMETV_E2E_BASE_URL);
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabasePublishableKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!externalBaseURL && (!supabaseUrl || !supabasePublishableKey)) {
  throw new Error(
    "Local Playwright preview requires VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY. " +
      "Provide real local/staging test credentials, or set DEGAMETV_E2E_BASE_URL to target an already-running test deployment. " +
      "Placeholder Supabase credentials are deliberately not supplied.",
  );
}

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: externalBaseURL ? undefined : {
    command: "npm run preview",
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      HOST: "127.0.0.1",
      PORT: "4173",
      VITE_SUPABASE_URL: supabaseUrl!,
      VITE_SUPABASE_PUBLISHABLE_KEY: supabasePublishableKey!,
      ...(process.env.VITE_SUPABASE_PROJECT_ID
        ? { VITE_SUPABASE_PROJECT_ID: process.env.VITE_SUPABASE_PROJECT_ID }
        : {}),
    },
  },
});
