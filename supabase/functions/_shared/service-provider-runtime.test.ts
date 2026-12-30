import assert from "node:assert/strict";
import test from "node:test";
import { loadCentralVaultProviderConfigs } from "./service-provider-runtime.ts";

function fakeDb(rows: unknown[]) {
  const calls: Array<{ method: string; args: unknown[] }> = [];
  const query = {
    select(columns: string) { calls.push({ method: "select", args: [columns] }); return query; },
    eq(column: string, value: string) { calls.push({ method: "eq", args: [column, value] }); return query; },
    is(column: string, value: null) { calls.push({ method: "is", args: [column, value] }); return query; },
    then<TResult1 = { data: unknown[]; error: null }, TResult2 = never>(
      onfulfilled?: ((value: { data: unknown[]; error: null }) => TResult1 | PromiseLike<TResult1>) | null,
      onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
    ) { return Promise.resolve({ data: rows, error: null }).then(onfulfilled, onrejected); },
  };
  return { db: { from: (table: string) => { calls.push({ method: "from", args: [table] }); return query; } } as never, calls };
}

test("loads metadata and resolves exact live/test credential and webhook capabilities from Central Vault", async () => {
  const { db, calls } = fakeDb([
    { id: "1", capability: "payments", provider_key: "paystack", enabled: true, is_live: false, priority: 2, health_status: "healthy", base_url: "https://pay.example", endpoints: { checkout: "/checkout" }, settings: { currency: "NGN" }, is_default: true, supported_regions: ["NG"], supported_currencies: ["NGN"] },
    { id: "2", capability: "payments", provider_key: "stripe", enabled: true, is_live: true, priority: 1, health_status: "healthy", base_url: "https://stripe.example", endpoints: {}, settings: {}, is_default: false, supported_regions: [], supported_currencies: [] },
  ]);
  const resolved: string[] = [];
  const providers = await loadCentralVaultProviderConfigs(db, "payments", { includeWebhookSecret: true }, async input => {
    resolved.push(`${input.capability}:${input.providerKey}:${input.secretKind}`);
    return `${input.capability}:${input.providerKey}:${input.secretKind}`;
  });
  assert.equal(providers.length, 2);
  assert.equal(providers[0].credential, "payments:paystack:test");
  assert.equal(providers[0].webhook_secret, "payments_webhook:paystack:test");
  assert.equal(providers[1].credential, "payments:stripe:live");
  assert.equal(providers[1].webhook_secret, "payments_webhook:stripe:live");
  assert.deepEqual(providers[0].settings, { currency: "NGN", supported_regions: ["NG"], supported_currencies: ["NGN"], is_default: true });
  assert.deepEqual(resolved, ["payments:paystack:test", "payments_webhook:paystack:test", "payments:stripe:live", "payments_webhook:stripe:live"]);
  assert.ok(calls.some(call => call.method === "eq" && call.args[0] === "capability" && call.args[1] === "payments"));
  assert.ok(calls.some(call => call.method === "is" && call.args[0] === "removed_at" && call.args[1] === null));
});

test("applies enabled, health and provider-key filters before resolving secrets", async () => {
  const { db } = fakeDb([
    { id: "1", provider_key: "good", enabled: true, is_live: false, health_status: "healthy" },
    { id: "2", provider_key: "disabled", enabled: false, is_live: false, health_status: "healthy" },
    { id: "3", provider_key: "unhealthy", enabled: true, is_live: false, health_status: "unhealthy" },
    { id: "4", provider_key: "other", enabled: true, is_live: false, health_status: "healthy" },
  ]);
  const resolved: string[] = [];
  const providers = await loadCentralVaultProviderConfigs(db, "email", { onlyEnabled: true, onlyHealthy: true, providerKey: "good" }, async input => {
    resolved.push(input.providerKey);
    return "credential";
  });
  assert.equal(providers.length, 1);
  assert.equal(providers[0].provider_key, "good");
  assert.deepEqual(resolved, ["good"]);
});

test("keeps missing secrets empty and propagates Central Vault outages", async () => {
  const { db } = fakeDb([{ id: "1", provider_key: "missing", enabled: true, is_live: false, health_status: "healthy" }]);
  const providers = await loadCentralVaultProviderConfigs(db, "email", {}, async () => null);
  assert.equal(providers[0].credential, "");
  assert.equal(providers[0].webhook_secret, null);
  await assert.rejects(loadCentralVaultProviderConfigs(db, "email", {}, async () => { throw new Error("CENTRAL_VAULT_UNREACHABLE"); }), /CENTRAL_VAULT_UNREACHABLE/);
});
