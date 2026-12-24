import test from "node:test";
import assert from "node:assert/strict";
import { executeCreatorDestinationOperation } from "./live-destination-user-adapter.ts";

test("KICK channel API contract yields creator stream URL, stream key and broadcaster status", async () => {
  const result = await executeCreatorDestinationOperation({
    provider_key: "kick", base_url: "https://api.kick.com",
    endpoints: { create_destination: "/public/v1/channels", destination_health: "/public/v1/channels", destination_status: "/public/v1/channels" },
    settings: {
      destination_operation_methods: { create_destination: "GET" },
      destination_id_path: "data.0.broadcaster_user_id",
      destination_stream_key_path: "data.0.stream.key",
      destination_ingest_url_path: "data.0.stream.url",
      destination_status_path: "data.0.stream.is_live",
    },
  }, {
    operation: "create_destination", accessToken: "kick-user-token", idempotencyKey: "kick-session-destination-001",
    externalAccountId: "42001", streamId: "session-1", title: "KICK live",
  }, async (url, init) => {
    assert.equal(String(url), "https://api.kick.com/public/v1/channels");
    assert.equal(init?.method, "GET");
    assert.equal(new Headers(init?.headers).get("Authorization"), "Bearer kick-user-token");
    return new Response(JSON.stringify({ data: [{
      broadcaster_user_id: 42001,
      stream: { key: "kick-secret-key", url: "rtmps://stream.kick.com/42001", is_live: false },
    }] }), { status: 200 });
  });
  assert.equal(result.externalDestinationId, "42001");
  assert.equal(result.ingestUrl, "rtmps://stream.kick.com/42001");
  assert.equal(result.streamKey, "kick-secret-key");
  assert.equal(result.status, "false");
});

test("Twitch Get Stream Key contract uses broadcaster_id and configured Client-Id header", async () => {
  const result = await executeCreatorDestinationOperation({
    provider_key: "twitch", base_url: "https://api.twitch.tv",
    endpoints: { create_destination: "/helix/streams/key" },
    settings: {
      oauth_client_id: "twitch-app-client",
      destination_operation_methods: { create_destination: "GET" },
      destination_query_mapping: { create_destination: { externalAccountId: "broadcaster_id" } },
      destination_id_source: "external_account",
      destination_stream_key_path: "data.0.stream_key",
      destination_ingest_url: "rtmps://live.twitch.tv/app",
      destination_headers: { "Client-Id": "{{oauth_client_id}}" },
    },
  }, {
    operation: "create_destination", accessToken: "twitch-user-token", idempotencyKey: "twitch-session-destination-001",
    externalAccountId: "98765", streamId: "session-2", title: "Twitch live",
  }, async (url, init) => {
    assert.equal(String(url), "https://api.twitch.tv/helix/streams/key?broadcaster_id=98765");
    assert.equal(new Headers(init?.headers).get("Client-Id"), "twitch-app-client");
    return new Response(JSON.stringify({ data: [{ stream_key: "twitch-secret-key" }] }), { status: 200 });
  });
  assert.equal(result.externalDestinationId, "98765");
  assert.equal(result.ingestUrl, "rtmps://live.twitch.tv/app");
  assert.equal(result.streamKey, "twitch-secret-key");
});
