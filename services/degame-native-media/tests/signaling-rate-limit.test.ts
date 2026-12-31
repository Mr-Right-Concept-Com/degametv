import assert from "node:assert/strict";
import test from "node:test";
import { createSignalingMessageRateLimiter } from "../src/signaling-rate-limit.js";

test("signaling limiter allows its configured initial burst", () => {
  const limiter = createSignalingMessageRateLimiter({ capacity: 3, refillPerSecond: 1, now: () => 0 });

  assert.deepEqual(limiter.consume(), { allowed: true, remaining: 2, retryAfterMs: 0 });
  assert.deepEqual(limiter.consume(), { allowed: true, remaining: 1, retryAfterMs: 0 });
  assert.deepEqual(limiter.consume(), { allowed: true, remaining: 0, retryAfterMs: 0 });
  assert.deepEqual(limiter.consume(), { allowed: false, remaining: 0, retryAfterMs: 1_000 });
});

test("signaling limiter refills fractionally at the configured rate", () => {
  let now = 0;
  const limiter = createSignalingMessageRateLimiter({ capacity: 2, refillPerSecond: 2, now: () => now });

  limiter.consume();
  limiter.consume();
  assert.equal(limiter.consume().retryAfterMs, 500);

  now = 500;
  assert.deepEqual(limiter.consume(), { allowed: true, remaining: 0, retryAfterMs: 0 });
});

test("signaling limiter caps accumulated tokens at capacity", () => {
  let now = 0;
  const limiter = createSignalingMessageRateLimiter({ capacity: 2, refillPerSecond: 10, now: () => now });

  limiter.consume();
  now = 10_000;
  assert.deepEqual(limiter.consume(), { allowed: true, remaining: 1, retryAfterMs: 0 });
  assert.deepEqual(limiter.consume(), { allowed: true, remaining: 0, retryAfterMs: 0 });
  assert.equal(limiter.consume().allowed, false);
});

test("signaling limiter does not mint tokens when the clock moves backwards", () => {
  let now = 1_000;
  const limiter = createSignalingMessageRateLimiter({ capacity: 1, refillPerSecond: 1, now: () => now });

  assert.equal(limiter.consume().allowed, true);
  now = 0;
  assert.equal(limiter.consume().allowed, false);
  now = 1_000;
  assert.equal(limiter.consume().allowed, false);
  now = 2_000;
  assert.equal(limiter.consume().allowed, true);
});

test("signaling limiter reports a bounded retry delay", () => {
  let now = 0;
  const limiter = createSignalingMessageRateLimiter({ capacity: 1, refillPerSecond: 4, now: () => now });

  limiter.consume();
  now = 125;
  const decision = limiter.consume();
  assert.equal(decision.allowed, false);
  assert.equal(decision.retryAfterMs, 125);
});

test("signaling limiter rejects invalid configuration", () => {
  assert.throws(() => createSignalingMessageRateLimiter({ capacity: 0 }), /capacity/i);
  assert.throws(() => createSignalingMessageRateLimiter({ capacity: Number.NaN }), /capacity/i);
  assert.throws(() => createSignalingMessageRateLimiter({ refillPerSecond: 0 }), /refill/i);
  assert.throws(() => createSignalingMessageRateLimiter({ refillPerSecond: Number.POSITIVE_INFINITY }), /refill/i);
});
