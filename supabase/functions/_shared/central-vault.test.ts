import assert from "node:assert/strict";
import test from "node:test";
import { CentralVaultResolveError, resolveCentralVaultSecret, saveCentralVaultSecret, revokeCentralVaultSecret } from "./central-vault.ts";

const assertionKey = "central-vault-workload-test-key";
const actorId = "11111111-1111-4111-8111-111111111111";
const decode64Url = (value: string) => Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - value.length % 4) % 4)), c => c.charCodeAt(0));

async function inspectAssertion(init: RequestInit, expectedAction: string) {
  const header = new Headers(init.headers).get("x-degame-vault-assertion");
  assert.ok(header);
  assert.equal(new Headers(init.headers).has("x-degame-vault-service-token"), false);
  assert.equal(new Headers(init.headers).has("authorization"), false);
  const [encoded, signature] = header.split(".");
  const scope = JSON.parse(new TextDecoder().decode(decode64Url(encoded)));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(assertionKey), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  assert.equal(await crypto.subtle.verify("HMAC", key, decode64Url(signature), new TextEncoder().encode(encoded)), true);
  const rawBody = String(init.body);
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(rawBody)));
  const bodyHash = btoa(String.fromCharCode(...digest)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  assert.equal(scope.requestHash, bodyHash);
  assert.equal(scope.action, expectedAction);
  assert.equal(scope.aud, "degame-vault-resolve");
  assert.ok(scope.exp > scope.iat && scope.exp - scope.iat <= 30);
  return { scope, body: JSON.parse(rawBody) };
}

test("resolves a credential through DeGame API with a short-lived body-bound HMAC assertion", async () => {
  let requestUrl = "";
  let requestInit: RequestInit | undefined;
  const secret = "provider-secret-value";
  const result = await resolveCentralVaultSecret({
    apiUrl: "https://degametv.com/base/path", assertionKey,
    capability: "live_streaming", providerKey: "example_provider", secretKind: "live",
    fetcher: async (input, init) => {
      requestUrl = input.toString(); requestInit = init;
      return new Response(JSON.stringify({ secret, version: 3 }), { status: 200 });
    },
  });
  assert.equal(result, secret);
  assert.equal(requestUrl, "https://degametv.com/api/admin/providers/vault");
  assert.equal(requestInit?.method, "POST");
  const inspected = await inspectAssertion(requestInit!, "resolve");
  assert.deepEqual(inspected.body, { action: "resolve", capability: "live_streaming", providerKey: "example_provider", secretKind: "live" });
  assert.equal(inspected.scope.actorId, undefined);
});

test("resolves creator credentials only with an actor-bound assertion", async () => {
  let requestInit: RequestInit | undefined;
  const result = await resolveCentralVaultSecret({
    apiUrl: "https://degametv.com", assertionKey, actorId,
    capability: "live_destination_oauth", providerKey: "connection_1234567890abcdef", secretKind: "live",
    fetcher: async (_input, init) => { requestInit = init; return new Response(JSON.stringify({ secret: "creator-token", version: 1 })); },
  });
  assert.equal(result, "creator-token");
  const inspected = await inspectAssertion(requestInit!, "resolve");
  assert.equal(inspected.scope.actorId, actorId);
  assert.deepEqual(inspected.body, { action: "resolve", capability: "live_destination_oauth", providerKey: "connection_1234567890abcdef", secretKind: "live" });
  await assert.rejects(resolveCentralVaultSecret({
    apiUrl: "https://degametv.com", assertionKey,
    capability: "live_destination_oauth", providerKey: "connection_1234567890abcdef", secretKind: "live",
  }), (error: unknown) => error instanceof CentralVaultResolveError && error.code === "INVALID_VAULT_ACTOR");
});

test("fails closed when API URL or HMAC assertion key is missing", async () => {
  await assert.rejects(resolveCentralVaultSecret({ apiUrl: null, assertionKey, capability: "email", providerKey: "resend", secretKind: "test" }),
    (error: unknown) => error instanceof CentralVaultResolveError && error.code === "MISSING_DEGAME_API_URL");
  await assert.rejects(resolveCentralVaultSecret({ apiUrl: "https://degametv.com", assertionKey: " ", capability: "email", providerKey: "resend", secretKind: "test" }),
    (error: unknown) => error instanceof CentralVaultResolveError && error.code === "MISSING_DEGAME_VAULT_ASSERTION_KEY");
});

test("rejects insecure remote API origins and invalid provider identifiers", async () => {
  await assert.rejects(resolveCentralVaultSecret({ apiUrl: "http://degametv.com", assertionKey, capability: "email", providerKey: "resend", secretKind: "test" }), /INSECURE_DEGAME_API_URL/);
  await assert.rejects(resolveCentralVaultSecret({ apiUrl: "https://degametv.com", assertionKey, capability: "email", providerKey: "bad provider", secretKind: "test" }), /INVALID_VAULT_PROVIDER_KEY/);
});

test("returns null for an unconfigured credential and rejects unauthorized Vault responses", async () => {
  const missing = await resolveCentralVaultSecret({ apiUrl: "https://degametv.com", assertionKey, capability: "email", providerKey: "resend", secretKind: "test", fetcher: async () => new Response(JSON.stringify({ secret: null }), { status: 200 }) });
  assert.equal(missing, null);
  await assert.rejects(resolveCentralVaultSecret({ apiUrl: "https://degametv.com", assertionKey, capability: "email", providerKey: "resend", secretKind: "test", fetcher: async () => new Response("{}", { status: 401 }) }), /CENTRAL_VAULT_RESOLVE_FAILED/);
});

test("saves and revokes creator credentials with separately scoped signed assertions", async () => {
  const requests: Array<{ init: RequestInit; action: string }> = [];
  const fetcher = async (_input: URL, init: RequestInit) => {
    const body = JSON.parse(String(init.body));
    requests.push({ init, action: body.action });
    return new Response(JSON.stringify(body.action === "save" ? { version: 2 } : { revoked: true }), { status: 200 });
  };
  const base = { apiUrl: "https://degametv.com", assertionKey, actorId, capability: "live_destination_oauth" as const, providerKey: "connection_1234567890abcdef", fetcher };
  assert.deepEqual(await saveCentralVaultSecret({ ...base, secret: "opaque-access-refresh-bundle" }), { version: 2 });
  assert.deepEqual(await revokeCentralVaultSecret(base), { revoked: true });
  const saved = await inspectAssertion(requests[0].init, "save");
  const revoked = await inspectAssertion(requests[1].init, "revoke");
  assert.equal(saved.scope.actorId, actorId);
  assert.equal(revoked.scope.actorId, actorId);
  assert.equal(saved.body.secret, "opaque-access-refresh-bundle");
  assert.equal(revoked.body.secret, undefined);
});

test("mutation assertions reject invalid actors, unscoped keys and test credentials", async () => {
  const base = { apiUrl: "https://degametv.com", assertionKey, actorId, capability: "live_destination_oauth" as const, providerKey: "connection_1234567890abcdef" };
  await assert.rejects(saveCentralVaultSecret({ ...base, actorId: "not-a-user", secret: "token" }), /INVALID_VAULT_ACTOR/);
  await assert.rejects(saveCentralVaultSecret({ ...base, providerKey: "arbitrary_provider_key", secret: "token" }), /INVALID_VAULT_PROVIDER_KEY/);
});
