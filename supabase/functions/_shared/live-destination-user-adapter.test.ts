import test from "node:test";
import assert from "node:assert/strict";
import { executeCreatorDestinationOperation } from "./live-destination-user-adapter.ts";

const provider = {
  provider_key: "external_destination",
  base_url: "https://api.provider.example",
  endpoints: {
    create_destination: "/v1/broadcasts",
    delete_destination: "/v1/broadcasts/delete",
    destination_health: "/v1/health",
    start_destination: "/v1/broadcasts/start",
    stop_destination: "/v1/broadcasts/stop",
    destination_status: "/v1/broadcasts/status",
  },
  settings: { destination_id_path: "data.broadcast.id", destination_status_path: "data.status", destination_message_path: "message", destination_stream_key_path: "data.stream_key", destination_ingest_url: "rtmps://ingest.provider.example/live" },
};
const baseRequest = { operation: "create_destination" as const, accessToken: "creator-oauth-token", idempotencyKey: "request-key-0123456789", streamId: "stream-1", title: "Live event" };

test("creator destination calls use the user's OAuth token, configured endpoint and idempotency key", async () => {
  let url = "", authorization = "", key = "", body = "";
  const result = await executeCreatorDestinationOperation(provider, baseRequest, async (input, init) => {
    url = String(input); authorization = new Headers(init?.headers).get("Authorization") ?? "";
    key = new Headers(init?.headers).get("Idempotency-Key") ?? ""; body = String(init?.body ?? "");
    return new Response(JSON.stringify({ data: { broadcast: { id: "destination-123" }, status: "created", stream_key: "private-stream-key" } }), { status: 201 });
  });
  assert.equal(url, "https://api.provider.example/v1/broadcasts");
  assert.equal(authorization, "Bearer creator-oauth-token");
  assert.equal(key, baseRequest.idempotencyKey);
  assert.equal(JSON.parse(body).stream_id, "stream-1");
  assert.equal(result.externalDestinationId, "destination-123");
});

test("creator destination adapter fails closed on insecure or cross-origin endpoints", async () => {
  await assert.rejects(() => executeCreatorDestinationOperation({ ...provider, base_url: "http://api.provider.example" }, baseRequest, async () => {
    throw new Error("must not call provider");
  }), /DESTINATION_PROVIDER_URL_INVALID/);
  await assert.rejects(() => executeCreatorDestinationOperation({ ...provider, endpoints: { ...provider.endpoints, create_destination: "//evil.example/path" } }, baseRequest, async () => {
    throw new Error("must not call provider");
  }), /DESTINATION_OPERATION_NOT_CONFIGURED/);
});

test("creator destination adapter rejects unsafe static headers and incomplete create responses", async () => {
  await assert.rejects(() => executeCreatorDestinationOperation({ ...provider, settings: { ...provider.settings, destination_headers: { Authorization: "override" } } }, baseRequest, async () =>
    new Response(JSON.stringify({ data: { broadcast: {} } }), { status: 201 })), /DESTINATION_HEADERS_INVALID/);
  await assert.rejects(() => executeCreatorDestinationOperation(provider, baseRequest, async () =>
    new Response(JSON.stringify({ data: { broadcast: {} } }), { status: 201 })), /DESTINATION_PROVIDER_RESPONSE_INCOMPLETE/);
});

test("provider-confirmed destination status is read without transmitting a request body", async () => {
  let method = "", body: unknown = "not-empty";
  const result = await executeCreatorDestinationOperation(provider, {
    operation: "destination_status", accessToken: "creator-oauth-token", idempotencyKey: "request-key-0123456789",
    externalDestinationId: "destination-123",
  }, async (_url, init) => {
    method = String(init?.method); body = init?.body;
    return new Response(JSON.stringify({ data: { status: "live" } }), { status: 200 });
  });
  assert.equal(method, "GET");
  assert.equal(body, undefined);
  assert.equal(result.status, "live");
});
