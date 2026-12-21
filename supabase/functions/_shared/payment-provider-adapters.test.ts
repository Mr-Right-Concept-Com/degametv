import {
  buildPaymentCheckoutRequest,
  parsePaymentCheckoutResponse,
} from "./payment-checkout-adapter.ts";
import {
  buildPaymentVerificationRequest,
  parsePaymentVerificationResponse,
  verifyPaymentWebhookSignature,
} from "./payment-verification-adapter.ts";
import {
  buildPaymentRefundRequest,
  parsePaymentRefundResponse,
} from "./payment-refund-adapter.ts";

const hex = (bytes: ArrayBuffer) => Array.from(new Uint8Array(bytes), value => value.toString(16).padStart(2, "0")).join("");
async function hmac(secret: string, message: string, algorithm: "SHA-256" | "SHA-512") {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: algorithm }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message)));
}
const checkoutInput = {
  email: "sandbox@example.invalid",
  amountMinor: 12500,
  amountMajor: 125,
  currency: "NGN",
  reference: "degame-sandbox-reference",
  callbackUrl: "https://degame.tv/payment/return",
  metadata: { purpose: "provider_contract_test" },
  productName: "DeGame sandbox contract test",
};

Deno.test("Paystack SHA-512 alias validates the actual SHA-512 webhook digest", async () => {
  const rawBody = JSON.stringify({ event: "charge.success", data: { reference: "degame-sandbox-reference" } });
  const secret = "test-webhook-secret";
  const signature = await hmac(secret, rawBody, "SHA-512");
  const valid = await verifyPaymentWebhookSignature(
    { signature_algorithm: "SHA-512", signature_header: "x-paystack-signature" },
    "paystack",
    secret,
    new Headers({ "x-paystack-signature": signature }),
    rawBody,
  );
  if (!valid) throw new Error("Paystack SHA-512 webhook signature was rejected.");
});

Deno.test("Paystack named SHA-512 algorithm validates and rejects tampering", async () => {
  const rawBody = JSON.stringify({ event: "charge.success" });
  const secret = "test-webhook-secret";
  const signature = await hmac(secret, rawBody, "SHA-512");
  const valid = await verifyPaymentWebhookSignature(
    { signature_algorithm: "paystack_hmac_sha512" },
    "paystack",
    secret,
    new Headers({ "x-paystack-signature": signature }),
    rawBody,
  );
  const tampered = await verifyPaymentWebhookSignature(
    { signature_algorithm: "paystack_hmac_sha512" },
    "paystack",
    secret,
    new Headers({ "x-paystack-signature": signature }),
    rawBody + " ",
  );
  if (!valid || tampered) throw new Error("Paystack signature validation did not enforce the raw body digest.");
});

Deno.test("Stripe timestamped webhook signatures are verified", async () => {
  const timestamp = String(Math.floor(Date.now() / 1000));
  const rawBody = JSON.stringify({ type: "checkout.session.completed" });
  const secret = "whsec_sandbox";
  const digest = await hmac(secret, timestamp + "." + rawBody, "SHA-256");
  const valid = await verifyPaymentWebhookSignature(
    { signature_algorithm: "stripe_hmac_sha256" },
    "stripe",
    secret,
    new Headers({ "stripe-signature": "t=" + timestamp + ",v1=" + digest }),
    rawBody,
  );
  if (!valid) throw new Error("Stripe webhook signature was rejected.");
});

Deno.test("Flutterwave verification hash is compared without a vendor-specific HMAC assumption", async () => {
  const valid = await verifyPaymentWebhookSignature(
    { signature_algorithm: "flutterwave_verif_hash" },
    "flutterwave",
    "sandbox-verification-hash",
    new Headers({ "verif-hash": "sandbox-verification-hash" }),
    "{}",
  );
  if (!valid) throw new Error("Flutterwave verification hash was rejected.");
});

Deno.test("checkout request builders produce provider-specific sandbox wire formats", () => {
  const paystack = buildPaymentCheckoutRequest({ providerKey: "paystack", credential: "test", settings: { checkout_adapter: "paystack" } }, checkoutInput);
  const paystackBody = JSON.parse(paystack.body);
  if (paystackBody.amount !== 12500 || paystackBody.reference !== checkoutInput.reference) throw new Error("Paystack checkout request mismatch.");

  const stripe = buildPaymentCheckoutRequest({ providerKey: "stripe", credential: "test", settings: { checkout_adapter: "stripe" } }, checkoutInput);
  const stripeBody = new URLSearchParams(stripe.body);
  if (stripe.headers["Content-Type"] !== "application/x-www-form-urlencoded" || stripeBody.get("mode") !== "payment" || stripeBody.get("line_items[0][price_data][unit_amount]") !== "12500") throw new Error("Stripe checkout request mismatch.");

  const flutterwave = buildPaymentCheckoutRequest({ providerKey: "flutterwave", credential: "test", settings: { checkout_adapter: "flutterwave" } }, checkoutInput);
  const flutterwaveBody = JSON.parse(flutterwave.body);
  if (flutterwaveBody.amount !== 125 || flutterwaveBody.tx_ref !== checkoutInput.reference) throw new Error("Flutterwave checkout request mismatch.");
});

Deno.test("checkout responses normalize Paystack, Stripe and Flutterwave redirects", () => {
  const paystack = parsePaymentCheckoutResponse("paystack", true, { status: true, data: { authorization_url: "https://checkout.paystack.com/sandbox", reference: "ps_ref" } }, "fallback");
  const stripe = parsePaymentCheckoutResponse("stripe", true, { url: "https://checkout.stripe.com/sandbox", id: "cs_test" }, "fallback");
  const flutterwave = parsePaymentCheckoutResponse("flutterwave", true, { status: "success", data: { link: "https://checkout.flutterwave.com/sandbox", id: "flw_ref" } }, "fallback");
  if (!paystack.checkoutUrl?.startsWith("https://checkout.paystack.com/") || paystack.checkoutId !== "ps_ref") throw new Error("Paystack response normalization failed.");
  if (!stripe.checkoutUrl?.startsWith("https://checkout.stripe.com/") || stripe.checkoutId !== "cs_test") throw new Error("Stripe response normalization failed.");
  if (!flutterwave.checkoutUrl?.startsWith("https://checkout.flutterwave.com/") || flutterwave.checkoutId !== "flw_ref") throw new Error("Flutterwave response normalization failed.");
});

Deno.test("payment verification and refund adapters preserve idempotency and normalize responses", () => {
  const paystackVerify = buildPaymentVerificationRequest({ providerKey: "paystack", settings: { verification_adapter: "paystack" }, baseUrl: "https://api.paystack.co", endpoint: "/transaction/verify", credential: "test", reference: "ref-1" });
  if (paystackVerify.method !== "GET" || !paystackVerify.url.pathname.endsWith("/ref-1")) throw new Error("Paystack verification request mismatch.");

  const stripeVerify = buildPaymentVerificationRequest({ providerKey: "stripe", settings: { verification_adapter: "stripe" }, baseUrl: "https://api.stripe.com", endpoint: "/v1/checkout/sessions/{reference}", credential: "test", reference: "degame-ref-2", checkoutId: "cs_test_123" });
  if (stripeVerify.method !== "GET" || !stripeVerify.url.pathname.endsWith("/cs_test_123")) throw new Error("Stripe verification must use the persisted Checkout Session ID.");

  const flutterwaveVerify = buildPaymentVerificationRequest({
    providerKey: "flutterwave",
    settings: { verification_adapter: "flutterwave", verify_method: "GET", verify_reference_mode: "query", verify_reference_param: "tx_ref" },
    baseUrl: "https://api.flutterwave.com",
    endpoint: "/v3/transactions/verify_by_reference",
    credential: "test",
    reference: "degame-ref-3",
  });
  if (flutterwaveVerify.method !== "GET" || flutterwaveVerify.url.pathname !== "/v3/transactions/verify_by_reference" || flutterwaveVerify.url.searchParams.get("tx_ref") !== "degame-ref-3") throw new Error("Flutterwave verification-by-reference request mismatch.");

  const refund = buildPaymentRefundRequest({
    providerKey: "paystack", settings: { refund_adapter: "paystack" }, baseUrl: "https://api.paystack.co", endpoint: "/refund",
    credential: "test", reference: "ref-1", transactionId: "txn-1", amountMinor: 12500, amountMajor: 125,
    currency: "NGN", reason: "sandbox contract test", refundId: "degame-idempotency-1",
  });
  const refundBody = JSON.parse(refund.body);
  if (refund.headers["Idempotency-Key"] !== "degame-idempotency-1" || refundBody.transaction !== "txn-1" || refundBody.amount !== 12500) throw new Error("Paystack refund request mismatch.");

  const normalized = parsePaymentVerificationResponse("paystack", true, { status: true, data: { status: "success", amount: 12500, currency: "NGN", id: 42 } }, "ref-1");
  const refundResult = parsePaymentRefundResponse("paystack", true, { status: true, data: { status: "processed", id: 9 } });
  if (!normalized.verified || normalized.amountMinor !== 12500 || normalized.currency !== "NGN") throw new Error("Paystack verification normalization failed.");
  if (!refundResult.succeeded || refundResult.providerRefundId !== "9") throw new Error("Paystack refund normalization failed.");
});

Deno.test("Stripe rejects stale webhook timestamps even when the HMAC is otherwise correct", async () => {
  const timestamp = String(Math.floor(Date.now() / 1000) - 301);
  const rawBody = JSON.stringify({ type: "checkout.session.completed", data: { object: { id: "cs_test_stale" } } });
  const secret = "whsec_sandbox";
  const digest = await hmac(secret, timestamp + "." + rawBody, "SHA-256");
  const valid = await verifyPaymentWebhookSignature(
    { signature_algorithm: "stripe_hmac_sha256" },
    "stripe",
    secret,
    new Headers({ "stripe-signature": "t=" + timestamp + ",v1=" + digest }),
    rawBody,
  );
  if (valid) throw new Error("A stale Stripe webhook timestamp was accepted.");
});

Deno.test("Stripe webhook signature binds the exact raw body and timestamp", async () => {
  const timestamp = String(Math.floor(Date.now() / 1000));
  const rawBody = JSON.stringify({ type: "checkout.session.completed", data: { object: { id: "cs_test_1" } } });
  const secret = "whsec_sandbox";
  const digest = await hmac(secret, timestamp + "." + rawBody, "SHA-256");
  const headers = new Headers({ "stripe-signature": "t=" + timestamp + ",v1=" + digest });
  const changedBody = await verifyPaymentWebhookSignature(
    { signature_algorithm: "stripe_hmac_sha256" }, "stripe", secret, headers, rawBody + " ",
  );
  const changedTimestamp = await verifyPaymentWebhookSignature(
    { signature_algorithm: "stripe_hmac_sha256" }, "stripe", secret,
    new Headers({ "stripe-signature": "t=" + (Number(timestamp) - 1) + ",v1=" + digest }), rawBody,
  );
  if (changedBody || changedTimestamp) throw new Error("Stripe signature did not bind raw body and timestamp.");
});
