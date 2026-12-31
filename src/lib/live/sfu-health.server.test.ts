import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { verifyConfiguredSfuHealth } from "./sfu-health.server";

const previousEndpoint = process.env.DEGAME_LIVE_SFU_HEALTH_URL;
const previousToken = process.env.DEGAME_LIVE_SFU_HEALTH_TOKEN;

afterEach(() => {
  if (previousEndpoint === undefined) delete process.env.DEGAME_LIVE_SFU_HEALTH_URL;
  else process.env.DEGAME_LIVE_SFU_HEALTH_URL = previousEndpoint;
  if (previousToken === undefined) delete process.env.DEGAME_LIVE_SFU_HEALTH_TOKEN;
  else process.env.DEGAME_LIVE_SFU_HEALTH_TOKEN = previousToken;
});

const validHealth = {
  ok: true,
  ready: true,
  service: "degame-sfu",
  node_id: "node-test-1",
  attestation: {
    algorithm: "HMAC-SHA256",
    endpoint_configured: true,
    claim_contract: ["node_id", "room_id", "session_id", "iat", "exp", "nonce"],
    max_ttl_seconds: 60,
  },
};

function configure() {
  process.env.DEGAME_LIVE_SFU_HEALTH_URL = "https://sfu.example.test/ignored/path";
  process.env.DEGAME_LIVE_SFU_HEALTH_TOKEN = "test-secret";
}

test("SFU health request refuses redirects and disables intermediary caching", async () => {
  configure();
  const result = await verifyConfiguredSfuHealth(async (input, init) => {
    assert.equal(String(input), "https://sfu.example.test/healthz");
    assert.equal(init?.redirect, "error");
    assert.equal(init?.cache, "no-store");
    assert.equal(new Headers(init?.headers).get("authorization"), "Bearer test-secret");
    return new Response(JSON.stringify(validHealth), { status: 200 });
  });
  assert.equal(result.verified, true);
});

test("SFU health redirect rejection fails closed", async () => {
  configure();
  const result = await verifyConfiguredSfuHealth(async (_input, init) => {
    assert.equal(init?.redirect, "error");
    throw new TypeError("redirect mode error");
  });
  assert.deepEqual(result, { verified: false, reason: "SFU health check could not be completed." });
});

test("SFU health response rejects an oversized declared body", async () => {
  configure();
  const result = await verifyConfiguredSfuHealth(async () => new Response("{}", {
    status: 200,
    headers: { "content-length": "20000" },
  }));
  assert.deepEqual(result, { verified: false, reason: "SFU health check could not be completed." });
});

test("SFU health response enforces the streaming byte limit", async () => {
  configure();
  const oversized = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new Uint8Array(12 * 1024));
      controller.enqueue(new Uint8Array(5 * 1024));
      controller.close();
    },
  });
  const result = await verifyConfiguredSfuHealth(async () => new Response(oversized, { status: 200 }));
  assert.deepEqual(result, { verified: false, reason: "SFU health check could not be completed." });
});

test("SFU health response rejects malformed JSON", async () => {
  configure();
  const result = await verifyConfiguredSfuHealth(async () => new Response("{not-json", { status: 200 }));
  assert.deepEqual(result, { verified: false, reason: "SFU health check could not be completed." });
});
