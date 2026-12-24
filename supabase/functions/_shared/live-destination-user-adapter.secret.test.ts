import test from "node:test";
import assert from "node:assert/strict";
import { executeCreatorDestinationOperation } from "./live-destination-user-adapter.ts";

test("provider ingest URL and stream key are returned only to the trusted server caller for Vault persistence", async () => {
  const result = await executeCreatorDestinationOperation({
    provider_key: "social_live", base_url: "https://api.provider.example",
    endpoints: { create_destination: "/v1/live" },
    settings: {
      destination_id_path: "data.id", destination_status_path: "data.status",
      destination_ingest_url_path: "data.ingest.url", destination_stream_key_path: "data.ingest.key",
    },
  }, {
    operation: "create_destination", accessToken: "creator-token", idempotencyKey: "request-012345678901",
    externalAccountId: "channel-42", streamId: "session-1", title: "Test live",
  }, async (url, init) => {
    assert.match(String(url), /^https:\/\/api\.provider\.example/);
    assert.equal(new Headers(init?.headers).get("Authorization"), "Bearer creator-token");
    return new Response(JSON.stringify({ data: { id: "dest-1", status: "created", ingest: {
      url: "rtmps://ingest.provider.example/app", key: "sensitive-stream-key",
    } } }), { status: 201 });
  });
  assert.equal(result.ingestUrl, "rtmps://ingest.provider.example/app");
  assert.equal(result.streamKey, "sensitive-stream-key");
  assert.equal(result.externalDestinationId, "dest-1");
});
