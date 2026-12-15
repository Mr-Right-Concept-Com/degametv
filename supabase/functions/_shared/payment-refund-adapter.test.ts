import { buildPaymentRefundRequest, parsePaymentRefundResponse } from "./payment-refund-adapter.ts";

const base = {
  providerKey: "paystack",
  settings: {},
  baseUrl: "https://payments.example",
  endpoint: "/refund",
  credential: "secret",
  reference: "order-123",
  transactionId: "transaction-123",
  amountMinor: 125000,
  amountMajor: 1250,
  currency: "NGN",
  reason: "Customer request",
  refundId: "refund-123",
  ticketId: "ticket-123",
  contributionId: null,
};

Deno.test("refund request encodes provider details inside the selected adapter", () => {
  const paystack = buildPaymentRefundRequest(base);
  const paystackBody = JSON.parse(paystack.body);
  if (paystack.adapter !== "paystack" || paystackBody.transaction !== base.transactionId || paystackBody.amount !== base.amountMinor) {
    throw new Error("Paystack refund request was not normalized.");
  }

  const stripe = buildPaymentRefundRequest({ ...base, providerKey: "stripe" });
  const stripeBody = JSON.parse(stripe.body);
  if (stripe.adapter !== "stripe" || stripeBody.payment_intent !== base.transactionId || stripeBody.metadata.degame_ticket_id !== base.ticketId) {
    throw new Error("Stripe refund request was not normalized.");
  }
});

Deno.test("refund adapter preserves idempotency and rejects cross-origin endpoints", () => {
  const request = buildPaymentRefundRequest(base);
  if (request.headers["Idempotency-Key"] !== base.refundId) {
    throw new Error("Refund idempotency key must be preserved.");
  }
  let rejected = false;
  try {
    buildPaymentRefundRequest({ ...base, endpoint: "https://attacker.example/refund" });
  } catch {
    rejected = true;
  }
  if (!rejected) throw new Error("Refund endpoint must remain on the configured provider origin.");
});

Deno.test("refund responses normalize provider states", () => {
  const paystack = parsePaymentRefundResponse("paystack", true, { status: true, data: { status: "processed", id: 99 } });
  if (!paystack.succeeded || paystack.providerRefundId !== "99") throw new Error("Paystack refund result was not normalized.");
  const stripe = parsePaymentRefundResponse("stripe", true, { status: "pending", id: "re_1" });
  if (!stripe.pending || stripe.providerRefundId !== "re_1") throw new Error("Stripe pending refund result was not normalized.");
  const failed = parsePaymentRefundResponse("flutterwave", false, { status: "success" });
  if (failed.succeeded || failed.pending) throw new Error("Failed HTTP refund responses must not be accepted.");
});
