import { test, expect } from "@playwright/test";

const supabaseUrl = process.env.VITE_SUPABASE_URL?.replace(/\/$/, "");
const endpoint = supabaseUrl ? `${supabaseUrl}/functions/v1/challenge-lifecycle` : null;

test.describe("J16 challenge lifecycle security boundary", () => {
  test("rejects unauthenticated lifecycle mutations", async ({ request }) => {
    test.skip(!endpoint, "Requires the configured local/staging Supabase URL.");
    const response = await request.post(endpoint!, {
      data: { action: "create", title: "Unauthorized attempt", slug: "unauthorized-attempt", challengeType: "judged" },
    });
    expect(response.status()).toBe(401);
    expect(await response.json()).toEqual({ error: "Authentication required." });
  });

  test("rejects malformed requests before privileged database access", async ({ request }) => {
    test.skip(!endpoint, "Requires the configured local/staging Supabase URL.");
    const response = await request.post(endpoint!, {
      headers: { Authorization: "Bearer invalid-session-token" },
      data: { action: "create", title: "x", slug: "INVALID SLUG", challengeType: "not-a-type" },
    });
    expect([400, 401]).toContain(response.status());
  });

  test("does not expose lifecycle actions through non-POST methods", async ({ request }) => {
    test.skip(!endpoint, "Requires the configured local/staging Supabase URL.");
    const response = await request.get(endpoint!);
    expect(response.status()).toBe(405);
  });
});
