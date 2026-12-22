import assert from "node:assert/strict";
import test from "node:test";
import { SupabaseAuthApiVerifier } from "./supabase-auth-api-verifier";

test("uses Supabase Auth to validate the token and returns trusted identity claims", async () => {
  let requestUrl = "";
  let requestInit: RequestInit | undefined;
  const verifier = new SupabaseAuthApiVerifier({
    supabaseUrl: "https://example.supabase.co",
    publishableKey: "sb_publishable_test",
    fetcher: async (input, init) => {
      requestUrl = String(input);
      requestInit = init;
      return Response.json({
        id: "user-123",
        email: "user@example.test",
        app_metadata: { role: "member" },
        user_metadata: { role: "admin" },
        is_anonymous: false,
      });
    },
  });

  const identity = await verifier.verifyBearerToken("valid-token");

  assert.equal(requestUrl, "https://example.supabase.co/auth/v1/user");
  assert.equal(new Headers(requestInit?.headers).get("apikey"), "sb_publishable_test");
  assert.equal(new Headers(requestInit?.headers).get("authorization"), "Bearer valid-token");
  assert.equal(identity.subject, "user-123");
  assert.equal(identity.role, "authenticated");
  assert.deepEqual(identity.claims.app_metadata, { role: "member" });
  assert.equal("user_metadata" in identity.claims, false);
});

test("rejects missing tokens and Auth API rejection", async () => {
  const verifier = new SupabaseAuthApiVerifier({
    supabaseUrl: "https://example.supabase.co",
    publishableKey: "sb_publishable_test",
    fetcher: async () => new Response(null, { status: 401 }),
  });

  await assert.rejects(verifier.verifyBearerToken(" "), /bearer token/i);
  await assert.rejects(verifier.verifyBearerToken("expired"), /rejected/i);
});

test("rejects an Auth response without a user id", async () => {
  const verifier = new SupabaseAuthApiVerifier({
    supabaseUrl: "https://example.supabase.co",
    publishableKey: "sb_publishable_test",
    fetcher: async () => Response.json({ id: null }),
  });

  await assert.rejects(verifier.verifyBearerToken("token"), /no verified user id/i);
});

test("rejects insecure non-local Supabase URLs", () => {
  assert.throws(
    () => new SupabaseAuthApiVerifier({
      supabaseUrl: "http://example.supabase.co",
      publishableKey: "sb_publishable_test",
    }),
    /HTTPS/i,
  );
});
