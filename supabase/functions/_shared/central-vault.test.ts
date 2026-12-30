import assert from "node:assert/strict";
import test from "node:test";
import { CentralVaultResolveError, resolveCentralVaultSecret } from "./central-vault.ts";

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
