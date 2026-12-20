import assert from "node:assert/strict";
import test from "node:test";
import { allowsTestPaymentProviders, providerMatchesRuntimeMode } from "../../supabase/functions/_shared/payment-provider-mode.js";

const canonicalRuntimeUrl = "https://production-runtime.example.invalid";

test("production runtime cannot enable test payment providers", () => {
  assert.equal(allowsTestPaymentProviders({runtimeEnvironment:"production",allowTestProviders:"true",runtimeUrl:canonicalRuntimeUrl,canonicalRuntimeUrl}),false);
  assert.equal(providerMatchesRuntimeMode(true,false),true);
  assert.equal(providerMatchesRuntimeMode(false,false),false);
});

test("isolated remote test runtime accepts only test-mode providers", () => {
  const enabled=allowsTestPaymentProviders({runtimeEnvironment:"test",allowTestProviders:"true",runtimeUrl:"https://isolated-runtime.example.invalid",canonicalRuntimeUrl});
  assert.equal(enabled,true);
  assert.equal(providerMatchesRuntimeMode(false,enabled),true);
  assert.equal(providerMatchesRuntimeMode(true,enabled),false);
});

test("the canonical production runtime cannot be switched into test mode", () => {
  assert.equal(allowsTestPaymentProviders({runtimeEnvironment:"test",allowTestProviders:"true",runtimeUrl:canonicalRuntimeUrl,canonicalRuntimeUrl}),false);
});

test("local loopback runtime is permitted only with explicit isolated test configuration", () => {
  assert.equal(allowsTestPaymentProviders({runtimeEnvironment:"test",allowTestProviders:"true",runtimeUrl:"http://127.0.0.1:54321",canonicalRuntimeUrl}),true);
  assert.equal(allowsTestPaymentProviders({runtimeEnvironment:"test",allowTestProviders:"true",runtimeUrl:"http://192.0.2.10:54321",canonicalRuntimeUrl}),false);
});

test("the isolated local Supabase gateway is permitted only in explicit test mode", () => {
  assert.equal(allowsTestPaymentProviders({runtimeEnvironment:"test",allowTestProviders:"true",runtimeUrl:"http://kong:8000",canonicalRuntimeUrl}),true);
  assert.equal(allowsTestPaymentProviders({runtimeEnvironment:"production",allowTestProviders:"true",runtimeUrl:"http://kong:8000",canonicalRuntimeUrl}),false);
});

test("missing, invalid, or insecure canonical runtime configuration fails closed", () => {
  for(const runtimeUrl of [undefined,"not-a-url","http://remote.example.invalid"])
    assert.equal(allowsTestPaymentProviders({runtimeEnvironment:"test",allowTestProviders:"true",runtimeUrl,canonicalRuntimeUrl}),false);
  assert.equal(allowsTestPaymentProviders({runtimeEnvironment:"test",allowTestProviders:"true",runtimeUrl:"https://isolated-runtime.example.invalid",canonicalRuntimeUrl:undefined}),false);
  assert.equal(providerMatchesRuntimeMode("false",true),false);
});
