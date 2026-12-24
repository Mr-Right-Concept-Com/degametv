import test from "node:test";
import assert from "node:assert/strict";
import { revokeOAuthToken } from "./live-destination-oauth.ts";

test("OAuth revocation supports client_secret_basic required by KICK", async () => {
  let authorization = "", body = "";
  await revokeOAuthToken({
    authorization_url: "https://id.kick.com/oauth/authorize",
    token_url: "https://id.kick.com/oauth/token",
    revoke_url: "https://id.kick.com/oauth/revoke",
    client_id: "kick client:id",
    redirect_uri: "https://app.example.com/callback",
    scopes: ["user:read"],
    token_auth_method: "client_secret_post",
    revoke_auth_method: "client_secret_basic",
  }, { token: "creator-token", clientSecret: "private:secret" }, async (_url, init) => {
    authorization = new Headers(init?.headers).get("Authorization") ?? "";
    body = String(init?.body ?? "");
    return new Response(null, { status: 200 });
  });
  const decoded = atob(authorization.replace(/^Basic /, ""));
  assert.equal(decoded, "kick+client%3Aid:private%3Asecret");
  assert.equal(new URLSearchParams(body).get("token"), "creator-token");
  assert.equal(new URLSearchParams(body).has("client_secret"), false);
});
