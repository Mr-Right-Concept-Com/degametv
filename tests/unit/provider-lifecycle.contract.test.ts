import assert from "node:assert/strict";
import test from "node:test";
import {
  acceptsNewProviderOperations,
  effectiveProviderState,
  findHistoricalServiceProvider,
  resolveServiceProviderCandidates,
  type ServiceProviderRuntimeConfig,
} from "../../supabase/functions/_shared/service-provider-fabric.ts";
import {
  resolveHistoricalPaymentProvider,
  routePaymentProvider,
  type PaymentProviderAdapter,
  type ProviderTransactionMapping,
  type RuntimeProviderConfig,
} from "../../supabase/functions/_shared/payments/provider-fabric.ts";

const serviceProvider = (overrides: Partial<ServiceProviderRuntimeConfig> = {}): ServiceProviderRuntimeConfig => ({
  id: "binding-1", capability: "payments", provider_key: "paystack", enabled: true,
  is_live: false, priority: 1, health_status: "healthy", base_url: "https://gateway.invalid",
  endpoints: {}, settings: {}, credential: "test-secret", ...overrides,
});
const paymentProvider = (overrides: Partial<RuntimeProviderConfig> = {}): RuntimeProviderConfig => ({
  id: "binding-1", provider_key: "paystack", enabled: true, is_live: false,
  priority: 1, is_default: true, supported_currencies: ["NGN"], supported_regions: ["NG"],
  health_status: "healthy", base_url: "https://gateway.invalid", endpoints: {}, settings: {},
  credential: "test-secret", webhook_secret: "webhook-secret", ...overrides,
});
const adapter: PaymentProviderAdapter = {
  providerKey: "paystack",
  initializeCheckout: async () => ({ redirectUrl: null, clientSecret: null, reference: "ref", providerMetadata: {} }),
  verifyWebhook: async () => ({ eventType: "charge.success", orderId: null, reference: "ref", amountMinor: 100, currency: "NGN", status: "paid", rawId: "evt" }),
  verifyTransaction: async () => ({ eventType: "verify", orderId: null, reference: "ref", amountMinor: 100, currency: "NGN", status: "paid", rawId: null }),
  initiateRefund: async () => ({ accepted: true, providerRefundId: "refund-1", status: "pending" }),
  healthCheck: async () => ({ ok: true, mode: "test", message: "ok" }),
};

test("effectiveProviderState preserves legacy fallback and the fail-closed enabled veto", () => {
  const legacyEnabledFallback = effectiveProviderState(undefined, true);
  assert.equal(legacyEnabledFallback, "ENABLED");
  assert.equal(effectiveProviderState(null, false), "DISABLED");
  assert.equal(effectiveProviderState("ENABLED", false), "DISABLED");
  assert.equal(effectiveProviderState("DRAINING", true), "DRAINING");
  assert.equal(effectiveProviderState("DISABLED", true), "DISABLED");
  assert.equal(effectiveProviderState("UNKNOWN" as never, true), "DISABLED");
});

test("new service operations accept only ENABLED and retain legacy behavior", () => {
  assert.equal(acceptsNewProviderOperations("ENABLED", true), true);
  assert.equal(acceptsNewProviderOperations("DRAINING", true), false);
  assert.equal(acceptsNewProviderOperations("DISABLED", true), false);
  assert.equal(acceptsNewProviderOperations(undefined, true), true);
  assert.equal(acceptsNewProviderOperations(undefined, false), false);
});

test("service provider candidate selector excludes draining, disabled and unhealthy bindings", () => {
  const candidates = resolveServiceProviderCandidates([
    serviceProvider({ provider_key: "enabled" }),
    serviceProvider({ id: "2", provider_key: "draining", lifecycle_state: "DRAINING" }),
    serviceProvider({ id: "3", provider_key: "disabled", lifecycle_state: "DISABLED" }),
    serviceProvider({ id: "4", provider_key: "unhealthy", health_status: "unhealthy" }),
  ], { capability: "payments", mode: "test", currency: "NGN", region: "NG" });
  assert.deepEqual(candidates.map(candidate => candidate.provider_key), ["enabled"]);
});

test("historical service lookup retains draining and disabled bindings", () => {
  const draining = serviceProvider({ lifecycle_state: "DRAINING" });
  const disabled = serviceProvider({ provider_key: "stripe", lifecycle_state: "DISABLED", enabled: false });
  assert.equal(findHistoricalServiceProvider([draining, disabled], "payments", "paystack"), draining);
  assert.equal(findHistoricalServiceProvider([draining, disabled], "payments", "stripe"), disabled);
});

test("payment new-operation routing excludes draining and disabled providers", () => {
  const providers = [
    paymentProvider(),
    paymentProvider({ id: "2", provider_key: "stripe", lifecycle_state: "DRAINING" }),
    paymentProvider({ id: "3", provider_key: "flutterwave", lifecycle_state: "DISABLED" }),
  ];
  const adapters = new Map([["paystack", adapter], ["stripe", { ...adapter, providerKey: "stripe" }], ["flutterwave", { ...adapter, providerKey: "flutterwave" }]]);
  const selected = routePaymentProvider(providers, adapters, { currency: "NGN", region: "NG", mode: "test" });
  assert.equal(selected?.provider.provider_key, "paystack");
  assert.equal(routePaymentProvider(providers.slice(1), adapters, { currency: "NGN", region: "NG", mode: "test" }), null);
});

test("historical payment lookup resolves a draining or disabled provider adapter", () => {
  const disabled = paymentProvider({ enabled: false, lifecycle_state: "DISABLED", health_status: "unhealthy" });
  const adapters = new Map([["paystack", adapter]]);
  const resolved = resolveHistoricalPaymentProvider([disabled], adapters, "paystack");
  assert.equal(resolved?.provider, disabled);
  assert.equal(resolved?.adapter, adapter);
  assert.equal(resolveHistoricalPaymentProvider([], adapters, "paystack"), null);
  assert.equal(resolveHistoricalPaymentProvider([disabled], new Map(), "paystack"), null);
});

test("provider transaction mapping keeps DeGame identifiers canonical", () => {
  const mapping: ProviderTransactionMapping = {
    id: "mapping-1",
    domainOrderId: "degame-order-1",
    paymentIntentId: "degame-intent-1",
    providerKey: "paystack",
    providerTransactionReference: "gateway-txn-77",
    providerCheckoutReference: "gateway-checkout-55",
    rawStatus: "success",
    createdAt: "2026-12-22T00:00:00.000Z",
    updatedAt: "2026-12-22T00:00:00.000Z",
  };
  assert.equal(mapping.domainOrderId, "degame-order-1");
  assert.equal(mapping.paymentIntentId, "degame-intent-1");
  assert.equal(mapping.providerTransactionReference, "gateway-txn-77");
});
