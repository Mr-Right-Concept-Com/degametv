import test from "node:test";
import assert from "node:assert/strict";
import { executeSimulcastRelayOperation } from "./simulcast-relay-adapter.ts";

const provider = {
  provider_key: "relay_service", capability: "live_relay", enabled: true, is_live: true,
  base_url: "https://relay.example.test",
  endpoints: { start_relay: "/v1/relays", stop_relay: "/v1/relays/stop", relay_status: "/v1/relays/status" },
  settings: { relay_id_path: "data.relay_id", relay_status_path: "data.status", relay_active_status_values: ["running"], relay_stopped_status_values: ["stopped"] },
  credential: "relay-provider-secret",
};

test("relay start sends source and destination secrets only to the configured HTTPS relay provider", async () => {
  let body = "", authorization = "";
  const result = await executeSimulcastRelayOperation(provider, {
    operation: "start_relay", sessionId: "session-123456789012",
    sourceUrl: "https://media.example.test/live/index.m3u8",
    destination: { targetId: "target-123", providerKey: "twitch", externalDestinationId: "channel-42",
      ingestUrl: "rtmps://ingest.example.test/app", streamKey: "private-stream-key" },
    idempotencyKey: "session-123456789012:target-123",
  }, async (url, init) => {
    assert.equal(String(url), "https://relay.example.test/v1/relays");
    authorization = new Headers(init?.headers).get("Authorization") ?? "";
    body = String(init?.body ?? "");
    return new Response(JSON.stringify({ data: { relay_id: "relay-abc", status: "running" } }), { status: 202 });
  });
  assert.equal(authorization, "Bearer relay-provider-secret");
  assert.equal(JSON.parse(body).destination.stream_key, "private-stream-key");
  assert.equal(result.relayId, "relay-abc");
  assert.equal(result.status, "running");
});

test("relay status and stop require provider confirmation", async () => {
  const status = await executeSimulcastRelayOperation(provider, {
    operation: "relay_status", sessionId: "session-123456789012", relayId: "relay-abc",
    idempotencyKey: "session-123456789012:target-123:status",
  }, async (url, init) => {
    assert.equal(String(url), "https://relay.example.test/v1/relays/status?relay_id=relay-abc");
    assert.equal(init?.method, "GET");
    return new Response(JSON.stringify({ data: { relay_id: "relay-abc", status: "running" } }), { status: 200 });
  });
  assert.equal(status.status, "running");
  const stopped = await executeSimulcastRelayOperation(provider, {
    operation: "stop_relay", sessionId: "session-123456789012", relayId: "relay-abc",
    idempotencyKey: "session-123456789012:target-123:stop",
  }, async (_url, init) => {
    assert.equal(init?.method, "DELETE");
    return new Response(JSON.stringify({ data: { relay_id: "relay-abc", status: "stopped" } }), { status: 200 });
  });
  assert.equal(stopped.status, "stopped");
});

test("relay adapter fails closed on inactive provider, insecure source and unconfirmed relay state", async () => {
  await assert.rejects(() => executeSimulcastRelayOperation({ ...provider, enabled: false }, {
    operation: "start_relay", sessionId: "session-123456789012", sourceUrl: "https://media.example.test/live.m3u8",
    destination: { targetId: "target-1", providerKey: "kick", externalDestinationId: "broadcaster",
      ingestUrl: "rtmps://ingest.example.test/app", streamKey: "secret" }, idempotencyKey: "session-123456789012:target-1",
  }), /LIVE_RELAY_PROVIDER_UNAVAILABLE/);
  await assert.rejects(() => executeSimulcastRelayOperation(provider, {
    operation: "start_relay", sessionId: "session-123456789012", sourceUrl: "http://media.example.test/live.m3u8",
    destination: { targetId: "target-1", providerKey: "kick", externalDestinationId: "broadcaster",
      ingestUrl: "rtmps://ingest.example.test/app", streamKey: "secret" }, idempotencyKey: "session-123456789012:target-1",
  }), /LIVE_RELAY_SOURCE_URL_INVALID/);
  await assert.rejects(() => executeSimulcastRelayOperation(provider, {
    operation: "start_relay", sessionId: "session-123456789012", sourceUrl: "https://media.example.test/live.m3u8",
    destination: { targetId: "target-1", providerKey: "kick", externalDestinationId: "broadcaster",
      ingestUrl: "rtmps://ingest.example.test/app", streamKey: "secret" }, idempotencyKey: "session-123456789012:target-1",
  }, async () => new Response(JSON.stringify({ data: { relay_id: "relay-abc", status: "queued" } }), { status: 202 })), /LIVE_RELAY_START_NOT_CONFIRMED/);
});
