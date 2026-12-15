import {
  buildPaymentCheckoutRequest,
  parsePaymentCheckoutResponse,
  resolvePaymentCheckoutAdapter,
} from "./payment-checkout-adapter.ts";

const base = {
  providerKey: "paystack",
  credential: "test-secret",
  settings: {},
};
const input = {
  email: "viewer@example.com",
  amountMinor: 125000,
  amountMajor: 1250,
  currency: "NGN",
  reference: "order-reference-123",
  callbackUrl: "https://degame.tv/payment/return",
  metadata: { screening_id: "screening-1", ticket_id: "ticket-1" },
  productName: "Premiere ticket",
};

Deno.test("Paystack checkout wire format is isolated and keeps DeGame amount in minor units", () => {
  const request = buildPaymentCheckoutRequest(base, input);
  const body = JSON.parse(request.body);
  if (request.adapter !== "paystack" || body.amount !== 125000 || body.reference !== input.reference) {
    throw new Error("Paystack adapter did not preserve the canonical checkout request.");
  }
  if (request.headers.Authorization !== "Bearer test-secret") {
    throw new Error("Payment credential must be attached only to the outbound adapter request.");
  }
});

Deno.test("Stripe checkout adapter emits form encoding and normalized metadata", () => {
  const request = buildPaymentCheckoutRequest({ ...base, providerKey: "stripe" }, input);
  const form = new URLSearchParams(request.body);
  if (request.adapter !== "stripe" || request.headers["Content-Type"] !== "application/x-www-form-urlencoded") {
    throw new Error("Stripe checkout must use its isolated form-encoded adapter.");
  }
  if (form.get("line_items[0][price_data][unit_amount]") !== "125000" || form.get("metadata[ticket_id]") !== "ticket-1") {
    throw new Error("Stripe adapter did not preserve canonical checkout data.");
  }
});

Deno.test("Flutterwave checkout adapter receives major-unit amount", () => {
  const request = buildPaymentCheckoutRequest({ ...base, providerKey: "flutterwave" }, input);
  const body = JSON.parse(request.body);
  if (request.adapter !== "flutterwave" || body.amount !== 1250 || body.tx_ref !== input.reference) {
    throw new Error("Flutterwave adapter did not preserve its declared amount contract.");
  }
});

Deno.test("checkout responses normalize to DeGame checkout URL and opaque provider reference", () => {
  const paystack = parsePaymentCheckoutResponse("paystack", true, {
    status: true,
    data: { authorization_url: "https://checkout.example/pay", reference: input.reference },
  }, input.reference);
  if (paystack.checkoutUrl !== "https://checkout.example/pay" || paystack.checkoutId !== input.reference) {
    throw new Error("Paystack response was not normalized.");
  }
  const stripe = parsePaymentCheckoutResponse("stripe", true, { url: "https://checkout.example/session", id: "cs_1" }, input.reference);
  if (stripe.checkoutUrl !== "https://checkout.example/session" || stripe.checkoutId !== "cs_1") {
    throw new Error("Stripe response was not normalized.");
  }
});

Deno.test("failed and unsupported checkout responses fail closed", () => {
  const failed = parsePaymentCheckoutResponse("paystack", false, { status: true }, input.reference);
  if (failed.checkoutUrl !== null || failed.checkoutId !== null) {
    throw new Error("An unsuccessful HTTP response must not produce checkout access.");
  }
  let rejected = false;
  try {
    resolvePaymentCheckoutAdapter({}, "unregistered-vendor");
  } catch {
    rejected = true;
  }
  if (!rejected) throw new Error("Database-supplied adapter keys must resolve only through the code-owned allowlist.");
});

Deno.test("Stripe callback query parameters are preserved", () => {
  const request = buildPaymentCheckoutRequest({ ...base, providerKey: "stripe" }, {
    ...input,
    callbackUrl: "https://degame.tv/payment/return?reference=order-1",
  });
  const form = new URLSearchParams(request.body);
  if (form.get("success_url") !== "https://degame.tv/payment/return?reference=order-1&session_id={CHECKOUT_SESSION_ID}") {
    throw new Error("Stripe adapter must append its session parameter without replacing existing callback query state.");
  }
});

Deno.test("Stripe adapter omits absent optional metadata instead of stringifying undefined", () => {
  const request = buildPaymentCheckoutRequest({ ...base, providerKey: "stripe" }, {
    ...input,
    metadata: { reference: input.reference, optional_id: undefined, absent_id: null },
  });
  const form = new URLSearchParams(request.body);
  if (form.has("metadata[optional_id]") || form.has("metadata[absent_id]")) {
    throw new Error("Absent optional metadata must not be sent to a payment provider.");
  }
});
