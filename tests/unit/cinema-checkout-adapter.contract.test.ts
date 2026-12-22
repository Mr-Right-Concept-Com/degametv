import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  routePaymentProvider,
  type PaymentProviderAdapter,
  type RuntimeProviderConfig,
} from "../../supabase/functions/_shared/payments/provider-fabric.ts";

const provider = (overrides: Partial<RuntimeProviderConfig> = {}): RuntimeProviderConfig => ({
  id: "binding-1",
  provider_key: "stripe",
  enabled: true,
  is_live: false,
  priority: 1,
  is_default: true,
  supported_currencies: ["USD"],
  supported_regions: [],
  health_status: "healthy",
  base_url: "https://gateway.invalid",
  endpoints: { checkout_initialize: "/checkout" },
  settings: { allowed_checkout_origins: ["https://checkout.example"] },
  credential: "test-credential",
  webhook_secret: "test-webhook",
  ...overrides,
});

const adapter = (initializeCheckout: PaymentProviderAdapter["initializeCheckout"]): PaymentProviderAdapter => ({
  providerKey: "stripe",
  initializeCheckout,
  verifyWebhook: async () => ({ eventType: "test", orderId: null, reference: "DTV_test", amountMinor: 100, currency: "USD", status: "pending", rawId: null }),
  verifyTransaction: async () => ({ eventType: "test", orderId: null, reference: "DTV_test", amountMinor: 100, currency: "USD", status: "pending", rawId: null }),
  initiateRefund: async () => ({ accepted: false, providerRefundId: null, status: "failed" }),
  healthCheck: async () => ({ ok: true, mode: "test", message: "ok" }),
});

test("cinema checkout routing rejects DRAINING and DISABLED rails", () => {
  const draining = provider({ lifecycle_state: "DRAINING" });
  const disabled = provider({ id: "binding-2", provider_key: "paystack", lifecycle_state: "DISABLED", enabled: false });
  const adapters = new Map([
    ["stripe", adapter(async () => ({ redirectUrl: "https://checkout.example/session", clientSecret: null, reference: "gw-session", providerMetadata: {} }))],
    ["paystack", { ...adapter(async () => ({ redirectUrl: null, clientSecret: null, reference: "x", providerMetadata: {} })), providerKey: "paystack" }],
  ]);
  assert.equal(routePaymentProvider([draining, disabled], adapters, { currency: "USD", region: "US", mode: "test" }), null);
});

test("cinema checkout routing enforces currency, region, health and runtime mode", () => {
  const eligible = provider({ supported_regions: ["US"] });
  const adapters = new Map([["stripe", adapter(async () => ({ redirectUrl: "https://checkout.example/session", clientSecret: null, reference: "gw-session", providerMetadata: {} }))]]);
  assert.equal(routePaymentProvider([eligible], adapters, { currency: "NGN", region: "US", mode: "test" }), null);
  assert.equal(routePaymentProvider([eligible], adapters, { currency: "USD", region: "NG", mode: "test" }), null);
  assert.equal(routePaymentProvider([provider({ is_live: true })], adapters, { currency: "USD", region: "US", mode: "test" }), null);
  assert.equal(routePaymentProvider([provider({ health_status: "unhealthy" })], adapters, { currency: "USD", region: "US", mode: "test" }), null);
  assert.ok(routePaymentProvider([eligible], adapters, { currency: "USD", region: "US", mode: "test" }));
});

test("cinema adapter initialization preserves canonical DTV order data and surfaces failures", async () => {
  const order = {
    id: "ticket-uuid",
    reference: "DTV_canonical-reference",
    amountMinor: 12500,
    currency: "USD",
    email: "guest@example.com",
    callbackUrl: "https://degame.tv/buy/screening",
    metadata: { screening_id: "screening-uuid", ticket_id: "ticket-uuid", product_name: "Premiere" },
  };
  const success = adapter(async (received, config) => {
    assert.equal(received.id, "ticket-uuid");
    assert.equal(received.reference, "DTV_canonical-reference");
    assert.equal(received.callbackUrl, order.callbackUrl);
    assert.equal(config.provider_key, "stripe");
    return { redirectUrl: "https://checkout.example/session", clientSecret: null, reference: "gateway-ref", providerMetadata: { provider_checkout_id: "gateway-ref" } };
  });
  const initialized = await success.initializeCheckout(order, provider());
  assert.equal(initialized.redirectUrl, "https://checkout.example/session");
  assert.equal(initialized.providerMetadata.provider_checkout_id, "gateway-ref");

  const failing = adapter(async () => { throw new Error("provider unavailable"); });
  await assert.rejects(() => failing.initializeCheckout(order, provider()), /provider unavailable/);
});

test("process-payment retains guest order, failure fulfillment, and isolated wallet contracts", () => {
  const source = readFileSync("supabase/functions/process-payment/index.ts", "utf8");
  assert.match(source, /create_guest_payment_order_v3/);
  assert.match(source, /"DTV_"/);
  assert.match(source, /guest_payment_orders/);
  assert.match(source, /screening_tickets/);
  assert.match(source, /payment_status:\s*"failed"/);
  assert.match(source, /method === "personal_wallet"/);
  assert.match(source, /purchase_personal_wallet_screening_ticket/);
  assert.match(source, /initializeCheckout/);
});
