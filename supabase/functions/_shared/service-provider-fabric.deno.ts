import {
  acceptsNewProviderOperations,
  effectiveProviderState,
  resolveServiceProviderCandidates,
  toPublicServiceProvider,
  type ServiceProviderCapability,
  type ServiceProviderRuntimeConfig,
} from "./service-provider-fabric.ts";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function provider(
  id: string,
  priority: number,
  overrides: Partial<ServiceProviderRuntimeConfig> = {},
): ServiceProviderRuntimeConfig {
  return {
    id,
    capability: "email",
    provider_key: "resend",
    enabled: true,
    lifecycle_state: "ENABLED",
    is_live: false,
    priority,
    health_status: "healthy",
    base_url: "https://api.example.com",
    endpoints: { send_email: "/emails" },
    settings: {},
    credential: "server-only-test-secret",
    webhook_secret: "server-only-webhook-secret",
    ...overrides,
  };
}

Deno.test("provider routing filters unsafe candidates and orders defaults before priority", () => {
  const candidates = resolveServiceProviderCandidates(
    [
      provider("slow", 20),
      provider("fast", 10, { provider_key: "mail-provider-b" }),
      provider("default", 50, {
        settings: { is_default: true, supported_regions: ["NG"], supported_currencies: ["NGN"] },
      }),
      provider("disabled", 1, { enabled: false, lifecycle_state: "DISABLED" }),
      provider("draining", 2, { lifecycle_state: "DRAINING" }),
      provider("missing-secret", 3, { credential: "" }),
      provider("unhealthy", 4, { health_status: "unhealthy" }),
      provider("wrong-region", 5, { settings: { supported_regions: ["US"] } }),
      provider("live-only", 6, { is_live: true }),
    ],
    { capability: "email", mode: "test", region: "NG", currency: "NGN", requireHealth: true },
  );

  assert(
    candidates.map(candidate => candidate.id).join(",") === "default,fast,slow",
    "only eligible test providers must remain, with deterministic default/priority ordering",
  );
});

Deno.test("public provider DTOs never expose server credentials or webhook secrets", () => {
  const publicProvider = toPublicServiceProvider(provider("public-check", 1));

  assert(!("credential" in publicProvider), "credential must not enter public provider DTOs");
  assert(!("webhook_secret" in publicProvider), "webhook secret must not enter public provider DTOs");
  assert(!("endpoints" in publicProvider), "private operation endpoints must not enter public DTOs");
});

Deno.test("provider lifecycle state is a fail-closed veto for new operations", () => {
  assert(
    effectiveProviderState(undefined, true) === "ENABLED",
    "legacy enabled rows must remain operational during rollout",
  );
  assert(
    effectiveProviderState("ENABLED", false) === "DISABLED",
    "legacy disabled flag must veto an enabled lifecycle row",
  );
  assert(
    effectiveProviderState("DRAINING", true) === "DRAINING",
    "draining providers must remain draining",
  );
  assert(
    acceptsNewProviderOperations("ENABLED", true),
    "enabled providers may receive new operations",
  );
  assert(
    !acceptsNewProviderOperations("DRAINING", true),
    "draining providers must not receive new operations",
  );
  assert(
    !acceptsNewProviderOperations("DISABLED", true),
    "disabled providers must not receive new operations",
  );
});
