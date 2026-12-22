import { test, expect } from "@playwright/test";

const supabaseUrl = process.env.VITE_SUPABASE_URL?.replace(/\/$/, "");
const endpoint = supabaseUrl ? `${supabaseUrl}/functions/v1/challenge-lifecycle` : null;

test.describe("J16 challenge lifecycle security boundary", () => {
  test("rejects unauthenticated lifecycle mutations", async ({ request }) => {
    test.skip(!endpoint, "Requires the configured local/staging Supabase URL.");
    const response = await request.post(endpoint!, {
      data: { action: "create", title: "Unauthorized attempt", slug: "unauthorized-attempt", challengeType: "judged" },
    });
    const body = await response.text();
    expect(response.status(), body).toBe(401);
    expect(JSON.parse(body)).toEqual({ error: "Authentication required." });
  });

  test("rejects malformed requests before privileged database access", async ({ request }) => {
    test.skip(!endpoint, "Requires the configured local/staging Supabase URL.");
    const response = await request.post(endpoint!, {
      headers: { Authorization: "Bearer invalid-session-token" },
      data: { action: "create", title: "x", slug: "INVALID SLUG", challengeType: "not-a-type" },
    });
    const body = await response.text();
    expect([400, 401], body).toContain(response.status());
  });

  test("rejects unauthenticated wallet reward fulfillment and reversal", async ({ request }) => {
    test.skip(!endpoint, "Requires the configured local/staging Supabase URL.");
    for (const data of [
      { action: "fulfill_reward", challengeId: "00000000-0000-4000-8000-000000000001", rewardId: "00000000-0000-4000-8000-000000000002" },
      { action: "reverse_reward", challengeId: "00000000-0000-4000-8000-000000000001", rewardId: "00000000-0000-4000-8000-000000000002", reason: "Unauthorized reversal attempt" },
    ]) {
      const response = await request.post(endpoint!, { data });
      expect(response.status()).toBe(401);
      expect(await response.json()).toEqual({ error: "Authentication required." });
    }
  });

  test("does not expose lifecycle actions through non-POST methods", async ({ request }) => {
    test.skip(!endpoint, "Requires the configured local/staging Supabase URL.");
    const response = await request.get(endpoint!);
    const body = await response.text();
    expect(response.status(), body).toBe(405);
  });
});
