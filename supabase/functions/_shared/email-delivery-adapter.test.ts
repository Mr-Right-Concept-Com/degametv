import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildEmailDeliveryRequest,
  isEmailDeliveryAdapterKey,
  isEmailDeliveryAccepted,
  parseEmailDeliveryResponse,
  resolveEmailDeliveryAdapter,
} from "./email-delivery-adapter.ts";

const message = {
  to: "viewer@example.com",
  subject: "Your DeGame ticket",
  html: "<p>You're in.</p>",
  text: "You're in.",
  idempotencyKey: "ticket-receipt-123",
};

test("adapter selection uses explicit adapter configuration before provider key", () => {
  assert.equal(resolveEmailDeliveryAdapter("mail-provider", { adapter: "resend" }), "resend");
  assert.equal(resolveEmailDeliveryAdapter("postmark", {}), "postmark");
  assert.equal(resolveEmailDeliveryAdapter("unknown", {}), null);
});

test("Resend request uses its native message contract and server-only bearer credential", () => {
  const request = buildEmailDeliveryRequest(
    "resend", {}, "resend-secret", "DeGame", "hello@example.com", "support@example.com", message,
  );
  assert.ok(request);
  assert.equal(request.adapter, "resend");
  assert.equal(request.headers.Authorization, "Bearer resend-secret");
  const body = JSON.parse(request.body);
  assert.deepEqual(body.to, ["viewer@example.com"]);
  assert.equal(body.from, "DeGame <hello@example.com>");
  assert.equal(body.reply_to, "support@example.com");
  assert.equal(body.subject, message.subject);
  assert.equal(body.html, message.html);
  assert.equal(body.text, message.text);
  assert.equal(request.body.includes("resend-secret"), false);
});

test("SendGrid request maps recipients, sender, reply-to and content parts", () => {
  const request = buildEmailDeliveryRequest(
    "sendgrid", {}, "sg-secret", "DeGame", "hello@example.com", null, message,
  );
  assert.ok(request);
  const body = JSON.parse(request.body);
  assert.deepEqual(body.personalizations[0].to, [{ email: "viewer@example.com" }]);
  assert.deepEqual(body.from, { email: "hello@example.com", name: "DeGame" });
  assert.equal(body.content.length, 2);
});

test("Postmark request maps the provider's PascalCase fields", () => {
  const request = buildEmailDeliveryRequest(
    "postmark", {}, "pm-secret", "DeGame", "hello@example.com", "support@example.com", message,
  );
  assert.ok(request);
  const body = JSON.parse(request.body);
  assert.equal(body.From, "DeGame <hello@example.com>");
  assert.equal(body.To, "viewer@example.com");
  assert.equal(body.ReplyTo, "support@example.com");
  assert.equal(body.HtmlBody, message.html);
  assert.equal(body.TextBody, message.text);
});

test("generic adapter preserves a provider-neutral JSON contract", () => {
  const request = buildEmailDeliveryRequest(
    "generic", { credential_header: "X-Provider-Key", credential_prefix: "" },
    "generic-secret", "DeGame", "hello@example.com", null, message,
  );
  assert.ok(request);
  assert.equal(request.headers["X-Provider-Key"], "generic-secret");
  const body = JSON.parse(request.body);
  assert.deepEqual(body.from, { name: "DeGame", email: "hello@example.com" });
  assert.deepEqual(body.to, ["viewer@example.com"]);
});

test("invalid credential headers and line breaks fail closed", () => {
  assert.equal(buildEmailDeliveryRequest(
    "resend", { credential_header: "Authorization\r\nX-Injected" },
    "secret", "DeGame", "hello@example.com", null, message,
  ), null);
  assert.equal(buildEmailDeliveryRequest(
    "resend", { credential_prefix: "Bearer\r\nInjected: yes" },
    "secret", "DeGame", "hello@example.com", null, message,
  ), null);
  assert.equal(buildEmailDeliveryRequest(
    "resend", {}, "  ", "DeGame", "hello@example.com", null, message,
  ), null);
});

test("delivery response IDs normalize across provider response shapes", () => {
  assert.deepEqual(parseEmailDeliveryResponse("resend", { id: "re_123" }), { providerMessageId: "re_123" });
  assert.deepEqual(parseEmailDeliveryResponse("postmark", { MessageID: "pm_123" }), { providerMessageId: "pm_123" });
  assert.deepEqual(parseEmailDeliveryResponse("sendgrid", { message_id: "sg_123" }), { providerMessageId: "sg_123" });
  assert.deepEqual(parseEmailDeliveryResponse("generic", null), { providerMessageId: null });
  assert.deepEqual(parseEmailDeliveryResponse("generic", {
    result: { message: { reference: "vendor-message-42" } },
  }, { message_id_path: "result.message.reference" }), { providerMessageId: "vendor-message-42" });
  assert.deepEqual(parseEmailDeliveryResponse("generic", {
    result: { message: { reference: "   " } },
  }, { message_id_path: "result.message.reference" }), { providerMessageId: null });
  assert.deepEqual(parseEmailDeliveryResponse("generic", {
    id: "fallback-id",
  }, { message_id_path: "result.message.reference" }), { providerMessageId: "fallback-id" });
  assert.deepEqual(parseEmailDeliveryResponse("generic", {
    id: "fallback-id",
  }, { message_id_path: "__proto__.polluted" }), { providerMessageId: "fallback-id" });
});

test("adapter key validation is case-insensitive but rejects unregistered adapters", () => {
  assert.equal(isEmailDeliveryAdapterKey("RESEND"), true);
  assert.equal(isEmailDeliveryAdapterKey("mailgun"), false);
});

test("delivery acknowledgement is adapter-specific and fail-closed", () => {
  assert.equal(isEmailDeliveryAccepted("resend", { id: "re_123" }, {}, 200), true);
  assert.equal(isEmailDeliveryAccepted("resend", { success: true }, {}, 200), false);
  assert.equal(isEmailDeliveryAccepted("postmark", { ErrorCode: 0, MessageID: "pm_123" }, {}, 200), true);
  assert.equal(isEmailDeliveryAccepted("postmark", { ErrorCode: 10, MessageID: "pm_123" }, {}, 200), false);
  assert.equal(isEmailDeliveryAccepted("sendgrid", null, {}, 202), true);
  assert.equal(isEmailDeliveryAccepted("sendgrid", {}, {}, 200), false);
  assert.equal(isEmailDeliveryAccepted("generic", { result: { state: "queued" } }, {
    acceptance_path: "result.state",
    acceptance_value: "queued",
  }, 200), true);
  assert.equal(isEmailDeliveryAccepted("generic", { result: { state: "rejected" } }, {
    acceptance_path: "result.state",
    acceptance_value: "queued",
  }, 200), false);
  assert.equal(isEmailDeliveryAccepted("generic", { ok: true }, {}, 200), false);
  assert.equal(isEmailDeliveryAccepted("generic", { ok: true }, {
    acceptance_path: "__proto__.polluted",
  }, 200), false);
  assert.equal(isEmailDeliveryAccepted("generic", { ok: true }, {
    acceptance_path: "constructor.name",
  }, 200), false);
  assert.equal(isEmailDeliveryAccepted("generic", Object.create({ ok: true }), {
    acceptance_path: "ok",
  }, 200), false);
  assert.equal(isEmailDeliveryAccepted("generic", { ok: true, error: "rejected" }, {
    acceptance_path: "ok",
  }, 200), false);
  assert.equal(isEmailDeliveryAccepted("generic", { ok: true }, {
    acceptance_path: "ok",
  }, 503), false);
});
