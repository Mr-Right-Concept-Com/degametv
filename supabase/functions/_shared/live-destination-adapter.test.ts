import test from "node:test";
import assert from "node:assert/strict";
import { executeLiveDestinationOperation } from "./live-destination-adapter.ts";
import type { ServiceProviderRuntimeConfig } from "./service-provider-fabric.ts";

const provider: ServiceProviderRuntimeConfig = {
  id: "provider-id", capability: "live_destinations", provider_key: "stream-platform",
  enabled: true, is_live: true, priority: 10, health_status: "healthy",
  base_url: "https://provider.example.test", endpoints: {
    create_destination: "/v1/destinations", delete_destination: "/v1/destinations",
    destination_health: "/v1/health",
  }, settings: {}, credential: "server-side-provider-token",
};

test("create destination sends authenticated idempotent request and validates external ID", async () => {
  let seenUrl = ""; let seenBody = ""; let seenAuth = ""; let seenKey = "";
  const result = await executeLiveDestinationOperation(provider, {
    operation: "create_destination", streamId: "stream-1", title: "Launch stream",
    visibility: "public", idempotencyKey: "idem-key-1234567890",
  }, async (url, init) => {
    seenUrl = String(url); seenBody = String(init?.body);
    seenAuth = new Headers(init?.headers).get("authorization") ?? "";
    seenKey = new Headers(init?.headers).get("idempotency-key") ?? "";
    return new Response(JSON.stringify({ destination_id: "destination-42", status: "created" }), { status: 201 });
  });
  assert.equal(seenUrl, "https://provider.example.test/v1/destinations");
  assert.equal(seenAuth, "Bearer server-side-provider-token");
  assert.equal(seenKey, "idem-key-1234567890");
  assert.equal(JSON.parse(seenBody).stream_id, "stream-1");
  assert.equal(result.externalDestinationId, "destination-42");
});

test("destination health does not send credentials in query or request body", async () => {
  let requestUrl = ""; let requestBody: unknown = "not-called";
  const result = await executeLiveDestinationOperation(provider, {
    operation: "destination_health", idempotencyKey: "health-key-1234567890",
  }, async (url, init) => {
    requestUrl = String(url); requestBody = init?.body;
    assert.equal(new Headers(init?.headers).get("authorization"), "Bearer server-side-provider-token");
    return new Response(JSON.stringify({ status: "healthy" }), { status: 200 });
  });
  assert.equal(requestUrl, "https://provider.example.test/v1/health");
  assert.equal(requestBody, undefined);
  assert.equal(result.status, "healthy");
});

test("rejects disabled, insecure, cross-origin, incomplete and invalid provider requests", async () => {
  await assert.rejects(() => executeLiveDestinationOperation({ ...provider, enabled: false }, {
    operation: "destination_health", idempotencyKey: "health-key-1234567890",
  }), /LIVE_DESTINATION_PROVIDER_UNAVAILABLE/);
  await assert.rejects(() => executeLiveDestinationOperation({ ...provider, base_url: "http://provider.example.test" }, {
    operation: "destination_health", idempotencyKey: "health-key-1234567890",
  }), /LIVE_DESTINATION_PROVIDER_URL_INVALID/);
  await assert.rejects(() => executeLiveDestinationOperation({ ...provider, endpoints: { ...provider.endpoints, destination_health: "//evil.test/health" } }, {
    operation: "destination_health", idempotencyKey: "health-key-1234567890",
  }), /LIVE_DESTINATION_OPERATION_NOT_CONFIGURED/);
  await assert.rejects(() => executeLiveDestinationOperation(provider, {
    operation: "create_destination", streamId: "stream-1", title: "x", idempotencyKey: "short",
  }), /LIVE_DESTINATION_IDEMPOTENCY_KEY_INVALID/);
  await assert.rejects(() => executeLiveDestinationOperation(provider, {
    operation: "create_destination", streamId: "stream-1", title: "x", idempotencyKey: "valid-key-1234567890",
  }, async () => new Response(JSON.stringify({ status: "created" }), { status: 201 })), /LIVE_DESTINATION_PROVIDER_RESPONSE_INCOMPLETE/);
});
