import test from "node:test";
import assert from "node:assert/strict";
import { executeCreatorDestinationOperation } from "./live-destination-user-adapter.ts";

test("provider configuration can map OAuth account identity into a GET-based stream-key contract", async () => {
  let requested = "";
  const result = await executeCreatorDestinationOperation({
    provider_key: "configured_social_platform",
    base_url: "https://api.provider.example",
    endpoints: { create_destination: "/v1/channels/stream-key" },
    settings: {
      destination_operation_methods: { create_destination: "GET" },
      destination_query_mapping: { create_destination: { externalAccountId: "broadcaster_id" } },
      destination_id_path: "data.channel_id",
      destination_status_path: "data.status",
      destination_stream_key_path: "data.stream_key",
      destination_ingest_url: "rtmps://ingest.provider.example/live",
    },
  }, {
    operation: "create_destination", accessToken: "creator-token", idempotencyKey: "key-1234567890123456",
    externalAccountId: "channel-789", streamId: "session-123", title: "My stream",
  }, async (url, init) => {
    requested = String(url);
    assert.equal(init?.method, "GET");
    assert.equal(init?.body, undefined);
    return new Response(JSON.stringify({ data: { channel_id: "channel-789", status: "ready", stream_key: "private-key" } }), { status: 200 });
  });
  assert.equal(requested, "https://api.provider.example/v1/channels/stream-key?broadcaster_id=channel-789");
  assert.equal(result.externalDestinationId, "channel-789");
  assert.equal(result.streamKey, "private-key");
  assert.equal(result.ingestUrl, "rtmps://ingest.provider.example/live");
});
