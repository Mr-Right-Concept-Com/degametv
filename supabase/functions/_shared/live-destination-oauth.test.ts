import test from "node:test";
import assert from "node:assert/strict";
import {
  buildOAuthAuthorizationUrl, createOAuthChallenge, createOAuthState, createOAuthVerifier,
  exchangeOAuthCode, refreshOAuthToken, revokeOAuthToken,
} from "./live-destination-oauth.ts";

const config = {
  authorization_url: "https://auth.example.test/authorize",
  token_url: "https://auth.example.test/token",
  revoke_url: "https://auth.example.test/revoke",
  client_id: "public-client",
  redirect_uri: "https://app.example.test/oauth/callback",
  scopes: ["channel:read", "channel:manage"],
  token_auth_method: "client_secret_post" as const,
};

test("PKCE state and verifier are random URL-safe values", async () => {
  const verifier = createOAuthVerifier();
  const challenge = await createOAuthChallenge(verifier);
  assert.match(verifier, /^[A-Za-z0-9_-]{64}$/);
  assert.match(challenge, /^[A-Za-z0-9_-]{43}$/);
  assert.match(createOAuthState(), /^[A-Za-z0-9_-]{43}$/);
});

test("authorization URL includes exact configured redirect, scopes and S256 PKCE", () => {
  const url = new URL(buildOAuthAuthorizationUrl(config, { state: "a".repeat(43), codeChallenge: "b".repeat(43) }));
  assert.equal(url.origin, "https://auth.example.test");
  assert.equal(url.searchParams.get("redirect_uri"), config.redirect_uri);
  assert.equal(url.searchParams.get("scope"), "channel:read channel:manage");
  assert.equal(url.searchParams.get("code_challenge_method"), "S256");
  assert.equal(url.searchParams.get("state"), "a".repeat(43));
});

test("authorization endpoint rejects insecure or malformed endpoints", () => {
  assert.throws(() => buildOAuthAuthorizationUrl({ ...config, authorization_url: "http://auth.example.test" }, { state: "a".repeat(43), codeChallenge: "b".repeat(43) }), /OAUTH_ENDPOINT_INVALID/);
  assert.throws(() => buildOAuthAuthorizationUrl(config, { state: "short", codeChallenge: "b".repeat(43) }), /OAUTH_REQUEST_INVALID/);
});

test("authorization code exchange sends PKCE verifier and validates token response", async () => {
  let body = "";
  const verifier = createOAuthVerifier();
  const tokens = await exchangeOAuthCode(config, { code: "authorization-code", verifier, clientSecret: "server-secret" }, async (_url, init) => {
    body = String(init?.body ?? "");
    return new Response(JSON.stringify({ access_token: "access", refresh_token: "refresh", token_type: "Bearer", expires_in: 3600 }), { status: 200 });
  });
  assert.equal(new URLSearchParams(body).get("code_verifier"), verifier);
  assert.equal(new URLSearchParams(body).get("client_secret"), "server-secret");
  assert.equal(tokens.access_token, "access");
  assert.equal(tokens.refresh_token, "refresh");
});

test("refresh and revoke use server-only credentials and fail closed", async () => {
  const calls: string[] = [];
  const fetcher: typeof fetch = async (url, init) => {
    calls.push(String(url));
    if (String(url).endsWith("/revoke")) return new Response(null, { status: 200 });
    return new Response(JSON.stringify({ access_token: "rotated", token_type: "Bearer" }), { status: 200 });
  };
  const rotated = await refreshOAuthToken(config, { refreshToken: "refresh", clientSecret: "secret" }, fetcher);
  assert.equal(rotated.access_token, "rotated");
  await revokeOAuthToken(config, { token: "rotated", clientSecret: "secret" }, fetcher);
  assert.deepEqual(calls, [config.token_url, config.revoke_url]);
  await assert.rejects(() => revokeOAuthToken({ ...config, revoke_url: undefined }, { token: "x", clientSecret: "y" }, fetcher), /OAUTH_REVOCATION_NOT_CONFIGURED/);
});


test("client_secret_basic form-encodes both credentials before Basic authentication", async () => {
  let authorization = "";
  const basicConfig = { ...config, token_auth_method: "client_secret_basic" as const, client_id: "client+id:with space" };
  await exchangeOAuthCode(basicConfig, { code: "code", verifier: createOAuthVerifier(), clientSecret: "secret+value:with space" }, async (_url, init) => {
    authorization = new Headers(init?.headers).get("Authorization") ?? "";
    return new Response(JSON.stringify({ access_token: "access", token_type: "Bearer" }), { status: 200 });
  });
  const decoded = atob(authorization.replace(/^Basic /, ""));
  const [client, secret] = decoded.split(":");
  assert.equal(client, "client%2Bid%3Awith+space");
  assert.equal(secret, "secret%2Bvalue%3Awith+space");
});


test("public PKCE clients exchange and refresh without a client secret", async () => {
  const publicConfig = { ...config, token_auth_method: "none" as const };
  const requests: Array<{ body: URLSearchParams; authorization: string | null }> = [];
  const fetcher: typeof fetch = async (_url, init) => {
    requests.push({
      body: new URLSearchParams(String(init?.body ?? "")),
      authorization: new Headers(init?.headers).get("Authorization"),
    });
    return new Response(JSON.stringify({ access_token: "access", token_type: "Bearer", refresh_token: "refresh" }), { status: 200 });
  };

  await exchangeOAuthCode(publicConfig, { code: "authorization-code", verifier: createOAuthVerifier() }, fetcher);
  await refreshOAuthToken(publicConfig, { refreshToken: "refresh" }, fetcher);

  assert.equal(requests.length, 2);
  for (const request of requests) {
    assert.equal(request.body.get("client_id"), publicConfig.client_id);
    assert.equal(request.body.has("client_secret"), false);
    assert.equal(request.authorization, null);
  }
  assert.equal(requests[0].body.get("grant_type"), "authorization_code");
  assert.equal(requests[1].body.get("grant_type"), "refresh_token");
});

test("confidential PKCE clients reject missing client secrets before network access", async () => {
  let called = false;
  const fetcher: typeof fetch = async () => {
    called = true;
    return new Response(JSON.stringify({ access_token: "access", token_type: "Bearer" }), { status: 200 });
  };
  await assert.rejects(
    () => exchangeOAuthCode(config, { code: "authorization-code", verifier: createOAuthVerifier() }, fetcher),
    /OAUTH_REQUEST_INVALID/,
  );
  await assert.rejects(
    () => refreshOAuthToken(config, { refreshToken: "refresh" }, fetcher),
    /OAUTH_REQUEST_INVALID/,
  );
  assert.equal(called, false);
});

test("provider token responses may express granted scopes as an array", async () => {
  const tokens = await exchangeOAuthCode(config, { code: "authorization-code", verifier: createOAuthVerifier(), clientSecret: "secret" }, async () =>
    new Response(JSON.stringify({ access_token: "access", token_type: "Bearer", scope: ["channel:read", "channel:manage"] }), { status: 200 }));
  assert.deepEqual(tokens.scope, ["channel:read", "channel:manage"]);
});
