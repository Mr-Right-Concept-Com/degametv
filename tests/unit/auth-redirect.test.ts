import assert from "node:assert/strict";
import test from "node:test";
import {
  buildAuthCallbackUrl,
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

test("deployed callback refuses to infer a protected deployment origin", () => {
  assert.throws(
    () =>
      resolveAuthCallbackOrigin(
        undefined,
        "https://deployment-preview.example",
      ),
    /VITE_AUTH_CALLBACK_ORIGIN/,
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

test("remote callback origin must use HTTPS", () => {
  assert.throws(
    () =>
      resolveAuthCallbackOrigin(
        "http://public.example",
        "https://preview.example",
      ),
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
