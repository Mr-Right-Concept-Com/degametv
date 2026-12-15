import {
  buildPaymentVerificationRequest,
  extractPaymentWebhookReference,
  normalizePaymentWebhookEvent,
  expectedPaymentSuccessEvent,
  parsePaymentVerificationResponse,
  verifyPaymentWebhookSignature,
} from "./payment-verification-adapter.ts";

Deno.test("payment verification request construction stays in adapter", () => {
  const paystack = buildPaymentVerificationRequest({
    providerKey: "paystack",
    settings: {},
    baseUrl: "https://payments.example",
    endpoint: "/transaction/verify",
    credential: "secret",
    reference: "order-123",
  });
  if (paystack.adapter !== "paystack" || paystack.method !== "GET" || paystack.url.pathname !== "/transaction/verify/order-123") {
    throw new Error("Paystack verification request was not normalized.");
  }

  const flutterwave = buildPaymentVerificationRequest({
    providerKey: "flutterwave",
    settings: {},
    baseUrl: "https://payments.example",
    endpoint: "/transactions/verify",
    credential: "secret",
    reference: "order-123",
  });
  if (flutterwave.adapter !== "flutterwave" || flutterwave.method !== "POST" || flutterwave.body !== JSON.stringify({ tx_ref: "order-123" })) {
    throw new Error("Flutterwave verification request was not normalized.");
  }
});

Deno.test("payment verification responses normalize minor units and opaque references", () => {
  const paystack = parsePaymentVerificationResponse("paystack", true, {
    status: true, data: { status: "success", amount: 125000, currency: "NGN", id: 44 },
  }, "order-123");
  if (!paystack.verified || paystack.amountMinor !== 125000 || paystack.transactionId !== "44") {
    throw new Error("Paystack verification response was not normalized.");
  }

  const flutterwave = parsePaymentVerificationResponse("flutterwave", true, {
    status: "success", data: { status: "successful", amount: 1250, currency: "NGN", id: 55 },
  }, "order-123");
  if (!flutterwave.verified || flutterwave.amountMinor !== 125000 || flutterwave.transactionId !== "55") {
    throw new Error("Flutterwave major-unit response was not normalized.");
  }
});

Deno.test("Stripe verification uses checkout reference and maps paid status", () => {
  const request = buildPaymentVerificationRequest({
    providerKey: "stripe", settings: {}, baseUrl: "https://payments.example",
    endpoint: "/sessions/{reference}", credential: "secret", reference: "order-123", checkoutId: "cs_123",
  });
  if (request.url.pathname !== "/sessions/cs_123") throw new Error("Stripe checkout ID must be used for session verification.");
  const result = parsePaymentVerificationResponse("stripe", true, {
    payment_status: "paid", amount_total: 125000, currency: "ngn", payment_intent: "pi_123",
  }, "order-123");
  if (!result.verified || result.currency !== "NGN" || result.transactionId !== "pi_123") {
    throw new Error("Stripe verification response was not normalized.");
  }
});

Deno.test("webhook event names and signatures are adapter-normalized", async () => {
  if (expectedPaymentSuccessEvent({}, "paystack") !== "charge.success") {
    throw new Error("Default success event was not resolved by the adapter.");
  }
  const raw = JSON.stringify({ event: "charge.success" });
  const secret = "webhook-secret";
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-512" }, false, ["sign"]);
  const signature = Array.from(new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(raw))), b => b.toString(16).padStart(2, "0")).join("");
  const headers = new Headers({ "x-paystack-signature": signature });
  if (!await verifyPaymentWebhookSignature({}, "paystack", secret, headers, raw)) {
    throw new Error("Valid webhook signature was rejected.");
  }
  if (await verifyPaymentWebhookSignature({}, "paystack", secret, new Headers({ "x-paystack-signature": "invalid" }), raw)) {
    throw new Error("Invalid webhook signature was accepted.");
  }
});

Deno.test("webhook envelopes normalize provider references inside the adapter", () => {
  const paystack = normalizePaymentWebhookEvent({}, "paystack", {
    event: "charge.success", data: { reference: "DTV_order1", id: 101 },
  });
  const flutterwave = normalizePaymentWebhookEvent({}, "flutterwave", {
    event: "charge.completed", data: { tx_ref: "DTVL_order2", id: 202 },
  });
  const stripe = normalizePaymentWebhookEvent({}, "stripe", {
    type: "checkout.session.completed",
    data: { object: { client_reference_id: "DTVG_order3", payment_intent: "pi_303" } },
  });
  if (paystack.reference !== "DTV_order1" || flutterwave.reference !== "DTVL_order2"
    || stripe.reference !== "DTVG_order3" || stripe.transactionId !== "pi_303") {
    throw new Error("Provider webhook envelope fields were not normalized.");
  }
  if (extractPaymentWebhookReference({ data: { tx_ref: "DTVW_order4" } }) !== "DTVW_order4") {
    throw new Error("Pre-routing webhook reference extraction failed.");
  }
});
