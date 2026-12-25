import { test } from "node:test";
import assert from "node:assert/strict";
import {
  allowsTestServiceProviders,
  providerMatchesRuntimeMode,
} from "./service-provider-mode.js";

const isolated = {
  runtimeEnvironment: "test",
  allowTestProviders: "true",
  runtimeUrl: "https://isolated-test.example.invalid",
  canonicalRuntimeUrl: "https://production.example.invalid",
};

test("test providers require explicit test mode and an isolated runtime", () => {
  assert.equal(allowsTestServiceProviders(isolated), true);
  assert.equal(allowsTestServiceProviders({ ...isolated, runtimeEnvironment: "production" }), false);
  assert.equal(allowsTestServiceProviders({ ...isolated, allowTestProviders: "false" }), false);
  assert.equal(allowsTestServiceProviders({ ...isolated, allowTestProviders: undefined }), false);
});

test("test providers reject a runtime sharing the canonical production origin", () => {
  assert.equal(allowsTestServiceProviders({
    ...isolated,
    runtimeUrl: "https://production.example.invalid",
  }), false);
});

test("test providers allow explicitly isolated local test runtimes", () => {
  for (const host of ["localhost", "127.0.0.1", "kong"]) {
    assert.equal(allowsTestServiceProviders({
      ...isolated,
      runtimeUrl: "http://" + host + ":54321",
    }), true);
  }
});

test("test providers reject insecure canonical origins and URL credentials", () => {
  assert.equal(allowsTestServiceProviders({
    ...isolated,
    canonicalRuntimeUrl: "http://production.example.invalid",
  }), false);
  assert.equal(allowsTestServiceProviders({
    ...isolated,
    runtimeUrl: "https://user:pass@isolated-test.example.invalid",
  }), false);
  assert.equal(allowsTestServiceProviders({
    ...isolated,
    canonicalRuntimeUrl: "https://user:pass@production.example.invalid",
  }), false);
});

test("test providers reject malformed and missing runtime URLs", () => {
  assert.equal(allowsTestServiceProviders({ ...isolated, runtimeUrl: "not a URL" }), false);
  assert.equal(allowsTestServiceProviders({ ...isolated, runtimeUrl: "" }), false);
  assert.equal(allowsTestServiceProviders({ ...isolated, canonicalRuntimeUrl: "" }), false);
});

test("provider runtime mode is selected without capability-specific assumptions", () => {
  assert.equal(providerMatchesRuntimeMode(false, true), true);
  assert.equal(providerMatchesRuntimeMode(true, true), false);
  assert.equal(providerMatchesRuntimeMode(true, false), true);
  assert.equal(providerMatchesRuntimeMode(false, false), false);
  assert.equal(providerMatchesRuntimeMode("true", false), false);
});
