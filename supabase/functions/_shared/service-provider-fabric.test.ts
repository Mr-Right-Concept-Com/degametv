import { test } from "node:test";
import assert from "node:assert/strict";
import {
  acceptsNewProviderOperations,
  effectiveProviderState,
  findHistoricalServiceProvider,
  resolveServiceProviderCandidates,
  routeServiceProvider,
  toPublicServiceProvider,
  type ServiceProviderRuntimeConfig,
  type ServiceCapabilityAdapter,
} from "./service-provider-fabric.ts";

function provider(overrides: Partial<ServiceProviderRuntimeConfig> = {}): ServiceProviderRuntimeConfig {
  return {
    id: "binding-1",
    capability: "email",
    provider_key: "resend",
    enabled: true,
    lifecycle_state: "ENABLED",
    is_live: false,
    priority: 100,
    health_status: "healthy",
    base_url: "https://api.resend.com",
    endpoints: { send_email: "/emails" },
    settings: {},
    credential: "server-only-credential",
    webhook_secret: "server-only-webhook-secret",
    ...overrides,
  };
}

test("legacy enabled flags map safely to provider lifecycle states", () => {
  assert.equal(effectiveProviderState(undefined, true), "ENABLED");
  assert.equal(effectiveProviderState(undefined, false), "DISABLED");
  assert.equal(effectiveProviderState("DRAINING", true), "DRAINING");
  assert.equal(effectiveProviderState("ENABLED", false), "DISABLED");
  assert.equal(acceptsNewProviderOperations("DRAINING", true), false);
  assert.equal(acceptsNewProviderOperations("ENABLED", false), false);
  assert.equal(acceptsNewProviderOperations("ENABLED", true), true);
});

test("new-operation routing excludes disabled, draining, uncredentialed and unhealthy bindings", () => {
  const candidates = resolveServiceProviderCandidates([
    provider({ provider_key: "healthy" }),
    provider({ id: "disabled", provider_key: "disabled", enabled: false }),
    provider({ id: "draining", provider_key: "draining", lifecycle_state: "DRAINING" }),
    provider({ id: "no-secret", provider_key: "no-secret", credential: "" }),
    provider({ id: "unhealthy", provider_key: "unhealthy", health_status: "unhealthy" }),
  ], { capability: "email", mode: "test" });
  assert.deepEqual(candidates.map(item => item.provider_key), ["healthy"]);
});

test("test and live bindings never cross runtime modes", () => {
  const candidates = resolveServiceProviderCandidates([
    provider({ provider_key: "test", is_live: false }),
    provider({ id: "live", provider_key: "live", is_live: true }),
  ], { capability: "email", mode: "test" });
  assert.deepEqual(candidates.map(item => item.provider_key), ["test"]);
});

test("health can be explicitly relaxed for diagnostic routing only", () => {
  const unknown = provider({ health_status: "unknown" });
  assert.equal(resolveServiceProviderCandidates([unknown], { capability: "email", mode: "test" }).length, 0);
  assert.equal(resolveServiceProviderCandidates([unknown], { capability: "email", mode: "test", requireHealth: false }).length, 1);
});

test("region and currency allowlists filter only when configured", () => {
  const allowed = provider({ settings: { supported_regions: ["NG"], supported_currencies: ["NGN"] } });
  const denied = provider({ id: "other", provider_key: "other", settings: { supported_regions: ["US"], supported_currencies: ["USD"] } });
  assert.deepEqual(resolveServiceProviderCandidates([allowed, denied], {
    capability: "email", mode: "test", region: "ng", currency: "ngn",
  }).map(item => item.provider_key), ["resend"]);
  assert.equal(resolveServiceProviderCandidates([allowed], {
    capability: "email", mode: "test", region: "US",
  }).length, 0);
  assert.equal(resolveServiceProviderCandidates([provider()], {
    capability: "email", mode: "test", region: "US", currency: "USD",
  }).length, 1);
});

test("candidate ordering is deterministic: default, priority, then provider key", () => {
  const candidates = resolveServiceProviderCandidates([
    provider({ id: "c", provider_key: "zeta", priority: 1 }),
    provider({ id: "b", provider_key: "beta", priority: 10 }),
    provider({ id: "a", provider_key: "alpha", priority: 10 }),
    provider({ id: "default", provider_key: "default", priority: 999, settings: { is_default: true } }),
  ], { capability: "email", mode: "test" });
  assert.deepEqual(candidates.map(item => item.provider_key), ["default", "zeta", "alpha", "beta"]);
});

test("adapter routing skips missing adapters and chooses the next compatible provider", async () => {
  const selected = provider({ provider_key: "first", priority: 1 });
  const fallback = provider({ id: "second", provider_key: "second", priority: 2 });
  const adapter: ServiceCapabilityAdapter<{ message: string }, string> = {
    capability: "email",
    providerKey: "second",
    async healthCheck() { return { ok: true, mode: "test", message: "healthy" }; },
    async execute(request) { return request.message; },
  };
  const routed = routeServiceProvider([selected, fallback], new Map([["email:second", adapter]]), {
    capability: "email", mode: "test",
  });
  assert.equal(routed?.provider.provider_key, "second");
  assert.equal(await routed?.adapter.execute({ message: "ok" }, fallback), "ok");
});

test("historical lookup can resolve disabled bindings for verified callbacks", () => {
  const removed = provider({ enabled: false, lifecycle_state: "DISABLED", is_live: true });
  assert.equal(findHistoricalServiceProvider([removed], "email", "resend"), removed);
  assert.equal(findHistoricalServiceProvider([removed], "payments", "resend"), null);
});

test("public provider projection excludes credentials, webhook secrets and private configuration", () => {
  const projected = toPublicServiceProvider(provider({
    settings: { internal_endpoint: "https://private.example", token: "never-return-this" },
  }) as ServiceProviderRuntimeConfig & { display_name?: string });
  assert.deepEqual(Object.keys(projected).sort(), [
    "capability", "display_name", "enabled", "health_status", "priority", "provider_key",
  ]);
  assert.equal(JSON.stringify(projected).includes("server-only"), false);
  assert.equal(JSON.stringify(projected).includes("private.example"), false);
});
