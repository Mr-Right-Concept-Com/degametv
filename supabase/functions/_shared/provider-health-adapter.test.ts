import { isSafeProviderBaseUrl, probeProviderHealth } from "./provider-health-adapter.ts";

Deno.test("provider health adapter rejects unsafe or credential-bearing origins", () => {
  if (!isSafeProviderBaseUrl("https://provider.example.test")) throw new Error("Public HTTPS origin should be accepted.");
  for (const value of [
    "http://provider.example.test",
    "https://user:pass@provider.example.test",
    "https://localhost",
    "https://127.0.0.1",
    "https://192.168.1.10",
    "https://service.internal",
  ]) {
    if (isSafeProviderBaseUrl(value)) throw new Error("Unsafe provider origin was accepted: " + value);
  }
});

Deno.test("provider health adapter normalizes the health response without leaking credentials", async () => {
  let requestedUrl = "";
  let authorization = "";
  const result = await probeProviderHealth({
    baseUrl: "https://provider.example.test",
    healthPath: "/health",
    credential: "test-secret",
    authHeader: "Authorization",
    authPrefix: "Bearer ",
  }, async (input, init) => {
    requestedUrl = String(input);
    authorization = new Headers(init?.headers).get("Authorization") ?? "";
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { "Content-Type": "application/json" } });
  });
  if (!result.healthy || result.status !== 200 || requestedUrl !== "https://provider.example.test/health"
    || authorization !== "Bearer test-secret") {
    throw new Error("Provider health request/response was not normalized.");
  }
});

Deno.test("provider health adapter rejects off-origin and non-relative health paths", async () => {
  let rejected = false;
  try {
    await probeProviderHealth({
      baseUrl: "https://provider.example.test",
      healthPath: "//other.example.test/health",
      credential: "secret",
    }, async () => new Response(JSON.stringify({ ok: true }), { status: 200 }));
  } catch {
    rejected = true;
  }
  if (!rejected) throw new Error("Off-origin health endpoint must fail closed.");
});
