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
    authPrefix: "Bearer ",
  }, fetcher);
  if (!result.healthy || result.status !== 200) throw new Error("Expected a healthy provider response.");
  if (requestedUrl !== "https://sandbox.provider.example/v1/health") throw new Error("Unexpected health URL.");
  if (requestedMethod !== "GET") throw new Error("Health checks must be read-only GET requests.");
  if (requestedAuthorization !== "Bearer test-only-secret") throw new Error("Test credential was not passed using the configured auth scheme.");
  if (requestedRedirect !== "manual") throw new Error("Health probes must not follow redirects.");
});

Deno.test("provider health probe rejects a success status without an explicit health contract", async () => {
  const fetcher: typeof fetch = async () => new Response(JSON.stringify({ message: "accepted" }), { status: 200 });
  const result = await probeProviderHealth({ baseUrl: "https://sandbox.provider.example", healthPath: "/health" }, fetcher);
  if (result.healthy) throw new Error("A generic HTTP 200 must not be treated as provider health success.");
});

Deno.test("provider health probe rejects redirects and malformed relative paths", async () => {
  const redirectFetcher: typeof fetch = async () => new Response(null, { status: 302, headers: { Location: "https://other.example/" } });
  const redirected = await probeProviderHealth({ baseUrl: "https://sandbox.provider.example", healthPath: "/health" }, redirectFetcher);
  if (redirected.healthy) throw new Error("A redirected health endpoint must not be accepted.");
  let called = false;
  const fetcher: typeof fetch = async () => { called = true; return new Response(JSON.stringify({ ok: true })); };
  for (const healthPath of ["//attacker.example/health", "https://attacker.example/health"]) {
    let rejected = false;
    try {
      await probeProviderHealth({ baseUrl: "https://sandbox.provider.example", healthPath }, fetcher);
    } catch {
      rejected = true;
    }
    if (!rejected) throw new Error("Unsafe health path was accepted.");
  }
  if (called) throw new Error("Invalid health paths must be rejected before network access.");
});

Deno.test("provider health base URL parser rejects embedded credentials and private hosts", () => {
  for (const value of ["https://user:pass@provider.example", "https://172.16.0.1", "https://10.1.2.3"]) {
    let rejected = false;
    try { safeProviderBaseUrl(value); } catch { rejected = true; }
    if (!rejected) throw new Error("Unsafe base URL was accepted.");
  }
});

Deno.test("provider health supports explicit vendor response contracts without assuming HTTP 200 is success", async () => {
  const cases = [
    { body: { status: "success", data: [] }, config: { successPath: "status", successValue: "success" } },
    { body: { id: "acct_test_123" }, config: { successPath: "id", successType: "string" as const } },
    { body: { data: [] }, config: { successPath: "data", successType: "array" as const } },
  ];
  for (const item of cases) {
    const fetcher: typeof fetch = async () => new Response(JSON.stringify(item.body), { status: 200 });
    const result = await probeProviderHealth({
      baseUrl: "https://sandbox.provider.example",
      healthPath: "/health",
      ...item.config,
    }, fetcher);
    if (!result.healthy) throw new Error("Configured vendor health response contract was not accepted.");
  }
  const invalidFetcher: typeof fetch = async () => new Response(JSON.stringify({ status: "error" }), { status: 200 });
  const invalid = await probeProviderHealth({
    baseUrl: "https://sandbox.provider.example",
    healthPath: "/health",
    successPath: "status",
    successValue: "success",
  }, invalidFetcher);
  if (invalid.healthy) throw new Error("A mismatched configured response contract was accepted.");
});
