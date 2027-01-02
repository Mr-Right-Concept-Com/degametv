import test from "node:test";
import assert from "node:assert/strict";
import { revokeOAuthToken } from "./live-destination-oauth.ts";

test("OAuth providers with public-client revocation can revoke without a client secret", async () => {
  let body = "", authorization = "";
  await revokeOAuthToken({
    authorization_url: "https://auth.provider.example/authorize",
    token_url: "https://auth.provider.example/token",
    revoke_url: "https://auth.provider.example/revoke",
    client_id: "public-client",
    redirect_uri: "https://app.example.com/callback",
    scopes: ["user:read"],
    token_auth_method: "client_secret_post",
    revoke_auth_method: "none",
  }, { token: "creator-token" }, async (_url, init) => {
    body = String(init?.body ?? "");
    authorization = new Headers(init?.headers).get("Authorization") ?? "";
    return new Response(null, { status: 200 });
  });
  assert.equal(new URLSearchParams(body).get("token"), "creator-token");
  assert.equal(new URLSearchParams(body).get("client_id"), "public-client");
  assert.equal(new URLSearchParams(body).has("client_secret"), false);
  assert.equal(authorization, "");
});

test("public PKCE token authentication is inherited by revocation when no override is configured", async () => {
  let body = "", authorization = "";
  await revokeOAuthToken({
    authorization_url: "https://auth.provider.example/authorize",
    token_url: "https://auth.provider.example/token",
    revoke_url: "https://auth.provider.example/revoke",
    client_id: "public-client",
    redirect_uri: "https://app.example.com/callback",
    scopes: ["user:read"],
    token_auth_method: "none",
  }, { token: "creator-token" }, async (_url, init) => {
    body = String(init?.body ?? "");
    authorization = new Headers(init?.headers).get("Authorization") ?? "";
    return new Response(null, { status: 200 });
  });
  assert.equal(new URLSearchParams(body).get("client_id"), "public-client");
  assert.equal(new URLSearchParams(body).get("token"), "creator-token");
  assert.equal(new URLSearchParams(body).has("client_secret"), false);
  assert.equal(authorization, "");
});
