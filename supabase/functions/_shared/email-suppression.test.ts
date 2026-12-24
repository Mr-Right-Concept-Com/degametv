import assert from "node:assert/strict";
import test from "node:test";
import { emailSuppressionHash } from "./email-suppression.ts";

test("email suppression identifiers are normalized and keyed", async () => {
  const secret = "a-stable-secret-of-at-least-thirty-two-characters";
  const first = await emailSuppressionHash(" Person@Example.com ", secret);
  const second = await emailSuppressionHash("person@example.com", secret);
  const otherKey = await emailSuppressionHash("person@example.com", secret + "-rotated");
  assert.equal(first, second);
  assert.notEqual(first, otherKey);
  assert.match(first, /^[a-f0-9]{64}$/);
});

test("email suppression hash rejects invalid addresses and weak keys", async () => {
  await assert.rejects(() => emailSuppressionHash("not-an-email", "a-stable-secret-of-at-least-thirty-two-characters"));
  await assert.rejects(() => emailSuppressionHash("person@example.com", "short"));
});
