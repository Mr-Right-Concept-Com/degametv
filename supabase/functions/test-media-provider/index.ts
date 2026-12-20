import { allowsTestPaymentProviders } from "../_shared/payment-provider-mode.js";

const allowTestPaymentProviders = allowsTestPaymentProviders({
  runtimeEnvironment: Deno.env.get("DEGAME_RUNTIME_ENVIRONMENT"),
  allowTestProviders: Deno.env.get("DEGAME_ALLOW_TEST_PAYMENT_PROVIDERS"),
  runtimeUrl: Deno.env.get("SUPABASE_URL"),
  canonicalRuntimeUrl: Deno.env.get("DEGAME_CANONICAL_RUNTIME_URL"),
});

function constantTimeEqual(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}

function json(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

Deno.serve(async request => {
  if (!allowTestPaymentProviders) return json({ error: "Not found." }, 404);
  if (request.method !== "POST" || !new URL(request.url).pathname.endsWith("/authorize")) {
    return json({ error: "Method not allowed." }, 405);
  }

  const expectedToken = Deno.env.get("DEGAME_TEST_MEDIA_PROVIDER_TOKEN") ?? "";
  const playbackUrl = Deno.env.get("DEGAME_TEST_PLAYBACK_URL") ?? "";
  const authorization = request.headers.get("authorization") ?? "";
  if (!expectedToken || !constantTimeEqual(authorization, `Bearer ${expectedToken}`)) {
    return json({ error: "Provider authorization failed." }, 401);
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return json({ error: "A playback authorization payload is required." }, 400);
  }
  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    return json({ error: "Playback authorization payload is invalid." }, 400);
  }

  let configuredPlaybackUrl: URL;
  try {
    configuredPlaybackUrl = new URL(playbackUrl);
  } catch {
    return json({ error: "Test playback media is not configured." }, 503);
  }
  if (configuredPlaybackUrl.protocol !== "https:" || configuredPlaybackUrl.username || configuredPlaybackUrl.password) {
    return json({ error: "Test playback media URL must use HTTPS." }, 503);
  }

  return json({
    authorized: true,
    playback_url: configuredPlaybackUrl.toString(),
    expires_at: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
    session_id: crypto.randomUUID(),
  });
});
