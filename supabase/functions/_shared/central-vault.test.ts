import assert from "node:assert/strict";
import test from "node:test";
import { CentralVaultResolveError, resolveCentralVaultSecret, saveCentralVaultSecret, revokeCentralVaultSecret } from "./central-vault.ts";

test("resolves a credential through the configured DeGame API using only the service-token header", async () => {
  let requestUrl = "";
  let requestInit: RequestInit | undefined;
  const secret = "provider-secret-value";
  const result = await resolveCentralVaultSecret({
    apiUrl: "https://degametv.com/base/path",
    serviceToken: "service-token",
    capability: "live_streaming",
    providerKey: "example_provider",
    secretKind: "live",
    fetcher: async (input, init) => {
      requestUrl = input.toString();
      requestInit = init;
      return new Response(JSON.stringify({ secret, version: 3 }), { status: 200 });
    },
  });
  assert.equal(result, secret);
  assert.equal(requestUrl, "https://degametv.com/api/admin/providers/vault");
  assert.equal(requestInit?.method, "POST");
  assert.equal(new Headers(requestInit?.headers).get("x-degame-vault-service-token"), "service-token");
  assert.equal(new Headers(requestInit?.headers).has("authorization"), false);
  assert.deepEqual(JSON.parse(String(requestInit?.body)), {
    action: "resolve", capability: "live_streaming", providerKey: "example_provider", secretKind: "live",
  });
});

test("fails closed when API URL or service token is missing", async () => {
  await assert.rejects(resolveCentralVaultSecret({ apiUrl: null, serviceToken: "token", capability: "email", providerKey: "resend", secretKind: "test" }), (error: unknown) => error instanceof CentralVaultResolveError && error.code === "MISSING_DEGAME_API_URL");
  await assert.rejects(resolveCentralVaultSecret({ apiUrl: "https://degametv.com", serviceToken: " ", capability: "email", providerKey: "resend", secretKind: "test" }), (error: unknown) => error instanceof CentralVaultResolveError && error.code === "MISSING_DEGAME_VAULT_SERVICE_TOKEN");
});

test("rejects insecure remote API origins and invalid provider identifiers", async () => {
  await assert.rejects(resolveCentralVaultSecret({ apiUrl: "http://degametv.com", serviceToken: "token", capability: "email", providerKey: "resend", secretKind: "test" }), /INSECURE_DEGAME_API_URL/);
  await assert.rejects(resolveCentralVaultSecret({ apiUrl: "https://degametv.com", serviceToken: "token", capability: "email", providerKey: "bad provider", secretKind: "test" }), /INVALID_VAULT_PROVIDER_KEY/);
});

test("returns null for an unconfigured credential and rejects unauthorized Vault responses", async () => {
  const missing = await resolveCentralVaultSecret({ apiUrl: "https://degametv.com", serviceToken: "token", capability: "email", providerKey: "resend", secretKind: "test", fetcher: async () => new Response(JSON.stringify({ secret: null }), { status: 200 }) });
  assert.equal(missing, null);
  await assert.rejects(resolveCentralVaultSecret({ apiUrl: "https://degametv.com", serviceToken: "token", capability: "email", providerKey: "resend", secretKind: "test", fetcher: async () => new Response("{}", { status: 401 }) }), (error: unknown) => error instanceof CentralVaultResolveError && error.status === 401);
});

 
test("saves user-scoped OAuth credentials through the restricted Central Vault service action", async () => {
  let body: Record<string, unknown> | undefined;
  let token = "";
  const result = await saveCentralVaultSecret({
    apiUrl: "https://degametv.com", serviceToken: "service-token", actorId: "123e4567-e89b-42d3-a456-426614174000",
    capability: "live_destination_oauth", providerKey: "connection_1234567890abcdef", secret: JSON.stringify({ access_token: "private" }),
    fetcher: async (_url, init) => { body = JSON.parse(String(init.body)); token = new Headers(init.headers).get("x-degame-vault-service-token") ?? ""; return new Response(JSON.stringify({ version: 1 }), { status: 200 }); },
  });
  assert.deepEqual(result, { version: 1 });
  assert.equal(token, "service-token");
  assert.deepEqual(body, { action: "service_save", capability: "live_destination_oauth", providerKey: "connection_1234567890abcdef", secretKind: "live", actorId: "123e4567-e89b-42d3-a456-426614174000", secret: JSON.stringify({ access_token: "private" }) });
});

test("revokes user-scoped OAuth credentials and rejects invalid actor/key inputs", async () => {
  let body: Record<string, unknown> | undefined;
  const result = await revokeCentralVaultSecret({
    apiUrl: "https://degametv.com", serviceToken: "service-token", actorId: "123e4567-e89b-42d3-a456-426614174000",
    capability: "live_destination_oauth", providerKey: "connection_1234567890abcdef",
    fetcher: async (_url, init) => { body = JSON.parse(String(init.body)); return new Response(JSON.stringify({ revoked: true }), { status: 200 }); },
  });
  assert.deepEqual(result, { revoked: true });
  assert.equal(body?.action, "service_delete");
  await assert.rejects(saveCentralVaultSecret({ apiUrl: "https://degametv.com", serviceToken: "token", actorId: "bad", capability: "live_destination_oauth", providerKey: "connection_1234567890abcdef", secret: "x", fetcher: async () => new Response("{}") }), /INVALID_VAULT_ACTOR/);
  await assert.rejects(saveCentralVaultSecret({ apiUrl: "https://degametv.com", serviceToken: "token", actorId: "123e4567-e89b-42d3-a456-426614174000", capability: "live_destination_oauth", providerKey: "bad", secret: "x", fetcher: async () => new Response("{}") }), /INVALID_VAULT_PROVIDER_KEY/);
  await assert.rejects(saveCentralVaultSecret({ apiUrl: "https://degametv.com", serviceToken: "token", actorId: "123e4567-e89b-42d3-a456-426614174000", capability: "live_destination_relay", providerKey: "connection_1234567890abcdef", secret: "x", fetcher: async () => new Response("{}") }), /INVALID_VAULT_PROVIDER_KEY/);
});
