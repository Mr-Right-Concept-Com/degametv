import assert from "node:assert/strict";
import test from "node:test";
import { resolveRuntimeApiBase } from "./runtime-api-config.ts";

test("runtime API resolver prefers an explicit server environment value", () => {
  assert.deepEqual(resolveRuntimeApiBase("https://api.example.test", { url: "https://fallback.example.test" }), {
    ok: true, url: "https://api.example.test", source: "environment",
  });
});

test("runtime API resolver reads a private platform setting string or object", () => {
  assert.deepEqual(resolveRuntimeApiBase(undefined, { url: "https://api.example.test/" }), {
    ok: true, url: "https://api.example.test", source: "platform_setting",
  });
  assert.deepEqual(resolveRuntimeApiBase(null, "https://api.example.test"), {
    ok: true, url: "https://api.example.test", source: "platform_setting",
  });
});

test("runtime API resolver fails closed for missing or unsafe URLs", () => {
  assert.deepEqual(resolveRuntimeApiBase(undefined, null), { ok: false, reason: "missing" });
  for (const value of [
    "http://api.example.test",
    "https://user:password@api.example.test",
    "https://api.example.test/path",
    "https://api.example.test/?token=secret",
    "https://api.example.test/#fragment",
    "not a URL",
  ]) {
    assert.deepEqual(resolveRuntimeApiBase(value, { url: "https://fallback.example.test" }), { ok: false, reason: "invalid" });
  }
});
