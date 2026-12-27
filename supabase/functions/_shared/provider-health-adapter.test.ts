import { strict as assert } from "node:assert";
import { test } from "node:test";
import { probeProviderHealth } from "./provider-health-adapter.ts";

test("provider health surfaces sanitized upstream HTTP error body", async () => {
  const result = await probeProviderHealth({
    baseUrl: "https://api.resend.com",
    healthPath: "/domains",
    credential: "re_test_secret_key_value_1234567890",
    successPath: "data",
    successType: "array",
  }, async (_input, init) => {
    assert.equal(init?.method, "GET");
    assert.equal(new Headers(init?.headers).get("authorization"), "Bearer re_test_secret_key_value_1234567890");
    return new Response(JSON.stringify({ name: "validation_error", message: "API key re_test_secret_key_value_1234567890 cannot access /domains; Authorization: Bearer re_test_secret_key_value_1234567890" }), { status: 400 });
  });
  assert.equal(result.healthy, false);
  assert.equal(result.status, 400);
  assert.equal(result.diagnosticCode, "restricted_sending_key");
  assert.match(result.diagnostic ?? "", /controlled POST \/emails test-send/);
  assert.doesNotMatch(result.diagnostic ?? "", /re_test_secret|Bearer|Authorization/i);
});
