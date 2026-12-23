import { isSafeProviderBaseUrl, probeProviderHealth, safeProviderBaseUrl } from "./provider-health-adapter.ts";

Deno.test("provider base URLs require a public HTTPS origin", () => {
  if (!isSafeProviderBaseUrl("https://sandbox.provider.example")) throw new Error("Expected public HTTPS origin to be accepted.");
  for (const value of [
    "http://provider.example",
    "https://user:password@provider.example",
    "https://localhost",
    "https://127.0.0.1",
    "https://10.0.0.8",
    "https://192.168.1.4",
    "https://service.internal",
  ]) {
    if (isSafeProviderBaseUrl(value)) throw new Error("Unsafe provider URL was accepted: " + value);
  }
});

Deno.test("provider health probe performs an authenticated GET without following redirects", async () => {
  let requestedUrl = "";
  let requestedMethod = "";
  let requestedAuthorization = "";
  let requestedRedirect = "";
  const fetcher: typeof fetch = async (input, init) => {
    requestedUrl = String(input);
    requestedMethod = String(init?.method);
    requestedAuthorization = new Headers(init?.headers).get("Authorization") ?? "";
    requestedRedirect = String(init?.redirect);
    return new Response(JSON.stringify({ status: true }), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  const result = await probeProviderHealth({
    baseUrl: "https://sandbox.provider.example",
    healthPath: "/v1/health",
    credential: "test-only-secret",
    authHeader: "Authorization",
    authPrefix: "Bea¶»§q«^