import assert from "node:assert/strict";
import test from "node:test";
import { emailEventStatus, emailSuppressionReason, pushEventStatus, safeProviderEventMetadata } from "./provider-event-handlers.ts";

test("email webhook event types map to delivery states", () => {
  assert.equal(emailEventStatus("email.delivered"), "delivered");
  assert.equal(emailEventStatus("email.delivery_delayed"), "delivery_delayed");
  assert.equal(emailEventStatus("email.complained"), "complained");
  assert.equal(emailEventStatus("email.unknown"), null);
});

test("only complaints and hard/permanent bounces suppress recipients", () => {
  assert.equal(emailSuppressionReason("email.complained", null), "spam_complaint");
  assert.equal(emailSuppressionReason("email.bounced", "hard"), "hard_bounce");
  assert.equal(emailSuppressionReason("email.bounced", "soft"), null);
  assert.equal(emailSuppressionReason("email.delivered", null), null);
});

test("push events map to delivery states without guessing unknown outcomes", () => {
  assert.equal(pushEventStatus("push.delivered"), "delivered");
  assert.equal(pushEventStatus("message.failed"), "failed");
  assert.equal(pushEventStatus("push.accepted"), "sent");
  assert.equal(pushEventStatus("push.queued"), null);
});

test("provider event metadata allowlists fields and excludes recipient PII", () => {
  assert.deepEqual(safeProviderEventMetadata({
    status: "delivered", country: "NG", email: "person@example.com", to: ["person@example.com"],
  }), { status: "delivered", country: "NG" });
});
