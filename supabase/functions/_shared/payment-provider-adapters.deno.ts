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
    { s¶»§q«^