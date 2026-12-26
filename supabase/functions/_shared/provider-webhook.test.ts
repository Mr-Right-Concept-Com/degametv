import { test } from "node:test";
import assert from "node:assert/strict";
import {
  isProviderWebhookConfig,
  normalizeProviderWebhookEvent,
  readProviderWebhookPath,
  sha256Hex,
  verifyProviderWebhookSignature,
} from "./provider-webhook.ts";

const encoder = new TextEncoder();
async function hmac(secret: Uint8Array, message: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", new Uint8Array(secret).buffer as ArrayBuffer, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(message)));
}
const base64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const hex = (bytes: Uint8Array) => Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");

test("provider webhook config rejects unknown schemes and unsafe header names", () => {
  assert.equal(isProviderWebhookConfig({ signature: { scheme: "svix" }, event_id_path: "data.id", event_type_path: "type" }), true);
  assert.equal(isProviderWebhookConfig({ signature: { scheme: "unknown" } }), false);
  assert.equal(isProviderWebhookConfig({ signature: { scheme: "hmac-sha256", signature_header: "X-Sig\r\nX-Evil" }, event_id_path: "id", event_type_path: "type" }), false);
  assert.equal(isProviderWebhookConfig({ signature: { scheme: "svix", tolerance_seconds: 1 }, event_type_path: "type" }), false);
});

test("provider webhook paths safely read nested objects and arrays", () => {
  const payload = { data: { items: [{ id: "evt_123" }] } };
  assert.equal(readProviderWebhookPath(payload, "data.items.0.id"), "evt_123");
  assert.equal(readProviderWebhookPath(payload, "data.missing.id"), undefined);
});

test("Svix signatures verify the raw body, event id and timestamp", async () => {
  const rawBody = JSON.stringify({ type: "email.delivered", data: { email_id: "em_123" } });
  const secretBytes = crypto.getRandomValues(new Uint8Array(32));
  const secret = `whsec_${base64(secretBytes)}`;
  const timestamp = "1798114800";
  const eventId = "msg_123";
  const signature = base64(await hmac(secretBytes, `${eventId}.${timestamp}.${rawBody}`));
  const headers = new Headers({
    "svix-id": eventId,
    "svix-timestamp": timestamp,
    "svix-signature": `v1,${signature}`,
  });
  const verified = await verifyProviderWebhookSignature({
    rawBody, headers, secret, config: { scheme: "svix" }, nowSeconds: Number(timestamp),
  });
  assert.deepEqual(verified, { eventId, timestamp });
  assert.equal(await verifyProviderWebhookSignature({
    rawBody: rawBody + " ", headers, secret, config: { scheme: "svix" }, nowSeconds: Number(timestamp),
  }), null);
  assert.equal(await verifyProviderWebhookSignature({
    rawBody, headers, secret, config: { scheme: "svix" }, nowSeconds: Number(timestamp) + 600,
  }), null);
});

test("generic HMAC signatures support configured header, prefix and hex encoding", async () => {
  const rawBody = '{"id":"evt_42","type":"media.ready"}';
  const secret = "runtime-secret";
  const signature = hex(await hmac(encoder.encode(secret), rawBody));
  const headers = new Headers({ "x-provider-signature": `sha256=${signature}` });
  const verified = await verifyProviderWebhookSignature({
    rawBody,
    headers,
    secret,
    config: { scheme: "hmac-sha256", signature_header: "x-provider-signature", prefix: "sha256=", encoding: "hex" },
  });
  assert.deepEqual(verified, { eventId: null, timestamp: null });
});

test("normalization requires stable event identity and type and hashes payload bytes", async () => {
  const payload = { id: "evt_42", type: "media.ready", created_at: "2026-12-24T10:00:00Z" };
  const normalized = normalizeProviderWebhookEvent(payload, {
    signature: { scheme: "hmac-sha256", signature_header: "x-signature" },
    event_id_path: "id",
    event_type_path: "type",
    occurred_at_path: "created_at",
  }, { eventId: null, timestamp: null });
  assert.deepEqual(normalized, {
    eventId: "evt_42",
    eventType: "media.ready",
    occurredAt: "2026-12-24T10:00:00.000Z",
  });
  assert.equal(normalizeProviderWebhookEvent({ id: "evt_42" }, {
    signature: { scheme: "hmac-sha256", signature_header: "x-signature" },
    event_id_path: "id",
    event_type_path: "type",
  }, { eventId: null, timestamp: null }), null);
  assert.match(await sha256Hex("payload"), /^[a-f0-9]{64}$/);
});
