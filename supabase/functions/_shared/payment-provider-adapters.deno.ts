import { verifyPaymentWebhookSignature } from "./payment-verification-adapter.ts";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

async function hmacSha512(secret: string, body: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-512" },
    false,
    ["sign"],
  );
  const digest = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body)),
  );
  return Array.from(digest, byte => byte.toString(16).padStart(2, "0")).join("");
}

Deno.test("Paystack SHA-512 alias validates the actual webhook digest", async () => {
  const secret = "isolated-provider-test-secret";
  const rawBody = JSON.stringify({
    event: "charge.success",
    data: { reference: "degame-test-reference", status: "success" },
  });
  const signature = await hmacSha512(secret, rawBody);

  const valid = await verifyPaymentWebhookSignature(
    { signature_algorithm: "SHA-512", signature_header: "x-paystack-signature" },
    "paystack",
    secret,
    new Headers({ "x-paystack-signature": signature }),
    rawBody,
  );

  assert(valid, "a valid SHA-512 HMAC must be accepted");
});

Deno.test("payment webhook verification rejects an invalid signature", async () => {
  const valid = await verifyPaymentWebhookSignature(
    { signature_algorithm: "SHA-512", signature_header: "x-paystack-signature" },
    "paystack",
    "isolated-provider-test-secret",
    new Headers({ "x-paystack-signature": "invalid-signature" }),
    JSON.stringify({ event: "charge.success" }),
  );

  assert(!valid, "an invalid provider signature must be rejected");
});
