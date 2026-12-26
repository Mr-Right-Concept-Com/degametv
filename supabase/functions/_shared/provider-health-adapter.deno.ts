import {
  isSafeProviderBaseUrl,
  probeProviderHealth,
  safeProviderBaseUrl,
} from "./provider-health-adapter.ts";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

Deno.test("provider health accepts public HTTPS origins and rejects unsafe targets", () => {
  assert(isSafeProviderBaseUrl("https://api.example.com"), "public HTTPS provider URL is safe");
  assert(!isSafeProviderBaseUrl("http://api.example.com"), "plain HTTP provider URL is unsafe");
  assert(!isSafeProviderBaseUrl("https://localhost"), "localhost is not a provider target");
  assert(!isSafeProviderBaseUrl("https://127.0.0.1"), "loopback addresses are not provider targets");
  assert(
    safeProviderBaseUrl("https://api.example.com").hostname === "api.example.com",
    "safe provider URL must be normalized",
  );
});

Deno.test("provider health probe uses server credentials and verifies the configured response", async () => {
  let authorization: string | null = null;
  const fetcher: typeof fetch = async (_input, init) => {
    authorization = new Headers(init?.headers).get("Authorization");
    return new Response(JSON.stringify({ status: "ok" }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };

  const result = await probeProviderHealth({
    baseUrl: "https://api.example.com",
    healthPath: "/health",
    credential: "server-only-test-secret",
    authHeader: "Authorization",
    authPrefix: "Bearer ",
    successPath: "status",
    successValue: "ok",
    successType: "string",
  }, fetcher);

  assert(result.healthy, "matching health response must be healthy");
  assert(result.status === 200, "health result must preserve the HTTP status");
  assert(
    authorization === "Bearer server-only-test-secret",
    "provider credential must be sent server-side",
  );
});
