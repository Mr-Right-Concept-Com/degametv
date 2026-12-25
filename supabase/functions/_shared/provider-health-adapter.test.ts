import { assertEquals } from "jsr:@std/assert@1";
import { probeProviderHealth } from "./provider-health-adapter.ts";

const config = { baseUrl: "https://api.resend.com", healthPath: "/domains", credential: "test_secret_credential", successPath: "data", successType: "array" as const };

Deno.test("provider health preserves a safe HTTP rejection diagnostic", async () => {
  const result = await probeProviderHealth(config, async () => new Response(JSON.stringify({ message: "Invalid API key" }), { status: 400 }));
  assertEquals(result.healthy, false);
  assertEquals(result.status, 400);
  assertEquals(result.diagnostic, "Invalid API key");
  assertEquals(result.diagnosticCode, undefined);
});

Deno.test("provider health redacts a credential echoed by an upstream response", async () => {
  const result = await probeProviderHealth(config, async () => new Response(JSON.stringify({ error: "Rejected test_secret_credential" }), { status: 400 }));
  assertEquals(result.diagnostic, "Rejected [redacted]");
});

Deno.test("provider health suppresses opaque long token diagnostics", async () => {
  const result = await probeProviderHealth(config, async () => new Response(JSON.stringify({ message: "Invalid token abcdefghijklmnopqrstuvwxyz1234567890" }), { status: 400 }));
  assertEquals(result.diagnostic, undefined);
});


Deno.test("provider health identifies Resend's restricted sending-only key response", async () => {
  const result = await probeProviderHealth(config, async () => new Response(JSON.stringify({ message: "This API key is restricted.", name: "restricted_api_key" }), { status: 401 }));
  assertEquals(result.healthy, false);
  assertEquals(result.status, 401);
  assertEquals(result.diagnosticCode, "restricted_api_key");
});

Deno.test("provider health accepts a valid configured response contract", async () => {
  const result = await probeProviderHealth(config, async () => new Response(JSON.stringify({ data: [] }), { status: 200 }));
  assertEquals(result.healthy, true);
  assertEquals(result.status, 200);
  assertEquals(result.diagnostic, undefined);
});
