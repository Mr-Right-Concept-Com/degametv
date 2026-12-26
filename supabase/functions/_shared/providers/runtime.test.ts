import { test } from "node:test";
import assert from "node:assert/strict";
import {
  invokeProvider,
  requireOperation,
  ProviderAdapterError,
} from "./runtime.ts";
import type { ServiceProviderRuntimeConfig } from "../service-provider-fabric.ts";

function provider(overrides: Partial<ServiceProviderRuntimeConfig> = {}): ServiceProviderRuntimeConfig {
  return {
    id: "binding-1",
    capability: "email",
    provider_key: "generic",
    enabled: true,
    is_live: false,
    priority: 10,
    health_status: "healthy",
    base_url: "https://api.example.com",
    endpoints: {
      send: {
        path: "/v1/send",
        method: "POST",
        auth_header: "Authorization",
        auth_scheme: "Bearer",
      },
    },
    settings: { idempotency_header: "Idempotency-Key" },
    credential: "server-secret",
    webhook_secret: null,
    ...overrides,
  };
}

function expectNotConfigured(operation: () => unknown) {
  assert.throws(operation, (error: unknown) =>
    error instanceof ProviderAdapterError && error.code === "PROVIDER_NOT_CONFIGURED");
}

test("generic runtime builds a same-origin HTTPS request from registry operation metadata", () => {
  const operation = requireOperation(provider(), "send");
  assert.equal(operation.url.toString(), "https://api.example.com/v1/send");
  assert.equal(operation.method, "POST");
  assert.equal(operation.headers.Authorization, "Bearer server-secret");
  assert.equal(operation.headers["Content-Type"], "application/json");
});

test("generic runtime rejects unsafe header names and cross-origin paths", () => {
  expectNotConfigured(() => requireOperation(provider({
    endpoints: { send: { path: "/send", method: "POST", auth_header: "Authorization\r\nX-Evil" } },
  }), "send"));
  expectNotConfigured(() => requireOperation(provider({
    endpoints: { send: { path: "//evil.example/steal", method: "POST", auth_header: "Authorization" } },
  }), "send"));
  expectNotConfigured(() => requireOperation(provider({
    base_url: "https://user:password@api.example.com",
  }), "send"));
});

test("generic runtime rejects CRLF in auth scheme, content type and Vault credential", () => {
  expectNotConfigured(() => requireOperation(provider({
    endpoints: { send: { path: "/send", method: "POST", auth_header: "Authorization", auth_scheme: "Bearer\r\nX-Evil: yes" } },
  }), "send"));
  expectNotConfigured(() => requireOperation(provider({
    endpoints: { send: { path: "/send", method: "POST", auth_header: "Authorization", content_type: "application/json\r\nX-Evil: yes" } },
  }), "send"));
  expectNotConfigured(() => requireOperation(provider({ credential: "secret\r\nX-Evil: yes" }), "send"));
});

test("generic runtime rejects malformed idempotency header configuration and values before fetch", async () => {
  const originalFetch = globalThis.fetch;
  let called = false;
  globalThis.fetch = async () => { called = true; return Response.json({ ok: true }); };
  try {
    await assert.rejects(
      invokeProvider(provider({ settings: { idempotency_header: "X-Key\r\nX-Evil" } }), {
        operation: "send", payload: { hello: "world" }, idempotencyKey: "order-1",
      }),
      (error: unknown) => error instanceof ProviderAdapterError && error.code === "PROVIDER_NOT_CONFIGURED",
    );
    await assert.rejects(
      invokeProvider(provider(), {
        operation: "send", payload: { hello: "world" }, idempotencyKey: "order-1\r\nX-Evil: yes",
      }),
      (error: unknown) => error instanceof ProviderAdapterError && error.code === "PROVIDER_NOT_CONFIGURED",
    );
    assert.equal(called, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("generic runtime sends idempotency key and normalized JSON payload without exposing secret in body", async () => {
  const originalFetch = globalThis.fetch;
  const captured: { current: { url: string; init?: RequestInit } | null } = { current: null };
  globalThis.fetch = async (input, init) => {
    captured.current = { url: String(input), init };
    return Response.json({ accepted: true, request_id: "provider-123" });
  };
  try {
    const response = await invokeProvider(provider(), {
      operation: "send",
      payload: { recipient: "viewer@example.com" },
      idempotencyKey: "order-123",
    });
    assert.deepEqual(response, { accepted: true, request_id: "provider-123" });
    assert.equal(captured.current?.url, "https://api.example.com/v1/send");
    assert.equal((captured.current?.init?.headers as Record<string, string>)["Idempotency-Key"], "order-123");
    assert.equal(String(captured.current?.init?.body).includes("server-secret"), false);
    assert.equal(captured.current?.init?.redirect, "error");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("generic runtime fails closed for non-JSON and non-success provider responses", async () => {
  const originalFetch = globalThis.fetch;
  try {
    globalThis.fetch = async () => new Response("not-json", { status: 200 });
    await assert.rejects(
      invokeProvider(provider(), { operation: "send", payload: {} }),
      (error: unknown) => error instanceof ProviderAdapterError && error.code === "PROVIDER_RESPONSE_INVALID",
    );
    globalThis.fetch = async () => Response.json({ error: "provider unavailable" }, { status: 503 });
    await assert.rejects(
      invokeProvider(provider(), { operation: "send", payload: {} }),
      (error: unknown) => error instanceof ProviderAdapterError && error.code === "PROVIDER_RESPONSE_INVALID",
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});
