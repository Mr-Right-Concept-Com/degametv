import assert from "node:assert/strict";
import test from "node:test";
import {
  buildAuthCallbackUrl,
  parseAuthEmailOtpCallback,
  resolveAuthCallbackOrigin,
} from "../../src/lib/auth-redirect";

test("local development may use its local origin", () => {
  assert.equal(
    resolveAuthCallbackOrigin(undefined, "http://localhost:8080"),
    "http://localhost:8080",
  );
});

test("deployed callback uses the explicitly configured public origin", () => {
  assert.equal(
    resolveAuthCallbackOrigin(
      "https://public.example",
      "https://preview.example",
    ),
    "https://public.example",
  );
});

test("deployed callback follows the active application origin when no override is configured", () => {
  assert.equal(
    resolveAuthCallbackOrigin(undefined, "https://deployment-preview.example"),
    "https://deployment-preview.example",
  );
});

test("callback origin rejects paths, query strings and fragments", () => {
  for (const value of [
    "https://public.example/auth",
    "https://public.example/?next=/start",
    "https://public.example/#callback",
  ]) {
    assert.throws(() =>
      resolveAuthCallbackOrigin(value, "https://preview.example"),
    );
  }
});

test("an insecure stale callback override falls back to the active HTTPS origin", () => {
  assert.equal(
    resolveAuthCallbackOrigin("http://public.example", "https://preview.example"),
    "https://preview.example",
  );
});

test("remote callback origin still rejects HTTP when the active origin is not secure", () => {
  assert.throws(
    () => resolveAuthCallbackOrigin("http://public.example", "http://preview.example"),
    /HTTPS/,
  );
});

test("callback URL preserves the requested internal destination", () => {
  const result = new URL(
    buildAuthCallbackUrl(
      "/auth",
      "/start?journey=creator",
      "https://public.example",
      "https://preview.example",
    ),
  );

  assert.equal(result.origin, "https://public.example");
  assert.equal(result.pathname, "/auth");
  assert.equal(result.searchParams.get("next"), "/start?journey=creator");
});


test("token-hash signup callbacks are parsed for explicit OTP verification", () => {
  assert.deepEqual(
    parseAuthEmailOtpCallback("?token_hash=opaque-token&type=signup"),
    { token_hash: "opaque-token", type: "signup" },
  );
});

test("token-hash callback parser rejects missing, oversized and unsupported values", () => {
  assert.equal(parseAuthEmailOtpCallback("?type=signup"), null);
  assert.equal(parseAuthEmailOtpCallback("?token_hash=x&type=unknown"), null);
  assert.equal(parseAuthEmailOtpCallback("?token_hash=%20&type=signup"), null);
  assert.equal(parseAuthEmailOtpCallback("?token_hash=" + "x".repeat(2049) + "&type=signup"), null);
});

test("token-hash callback parser accepts supported recovery and invite OTP types", () => {
  assert.deepEqual(
    parseAuthEmailOtpCallback("?token_hash=recovery-token&type=recovery"),
    { token_hash: "recovery-token", type: "recovery" },
  );
  assert.deepEqual(
    parseAuthEmailOtpCallback("?token_hash=invite-token&type=invite"),
    { token_hash: "invite-token", type: "invite" },
  );
});


test("token-hash callback parser accepts reauthentication OTP type", () => {
  assert.deepEqual(
    parseAuthEmailOtpCallback("?token_hash=reauth-token&type=reauthentication"),
    { token_hash: "reauth-token", type: "reauthentication" },
  );
});
