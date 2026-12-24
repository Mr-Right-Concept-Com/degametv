import { createClient } from "npm:@supabase/supabase-js@2";

const json = (status: number, body: Record<string, unknown>) => new Response(JSON.stringify(body), {
  status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
});
const isRecord = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === "object" && !Array.isArray(value);
const secureEqual = (a: string, b: string) => {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
};

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json(405, { error: "Method not allowed." });
  const url = Deno.env.get("SUPABASE_URL"), service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !service) return json(503, { error: "Email provider health check unavailable." });
  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const supplied = req.headers.get("x-internal-worker-token") ?? "";
  const { data: expected } = await admin.rpc("get_event_notification_worker_secret");
  const authorized = req.headers.get("Authorization") === "Bearer " + service ||
    (typeof expected === "string" && supplied.length >= 32 && secureEqual(supplied, expected));
  if (!authorized) return json(403, { error: "Forbidden." });
  const requestBody = await req.json().catch(() => null);
  const providerKey = isRecord(requestBody) && typeof requestBody.providerKey === "string" && /^[a-z][a-z0-9_-]{1,63}$/.test(requestBody.providerKey)
    ? requestBody.providerKey : null;
  if (!providerKey) return json(400, { error: "A registered email provider key is required." });
  const { data: rows, error } = await admin.rpc("get_service_provider_routing_config" as never, { p_capability: "email" } as never) as unknown as {
    data: Array<{ id: string; provider_key: string; is_live: boolean; base_url: string; settings: Record<string, unknown>; credential: string }> | null;
    error: unknown;
  };
  if (error || !Array.isArray(rows)) return json(503, { error: "Email provider registry is unavailable." });
  const provider = rows.find(row => row.provider_key === providerKey);
  if (!provider?.credential || !provider.base_url) return json(503, { error: "Resend credential is not configured for the selected runtime mode." });
  const fromEmail = typeof provider.settings?.from_email === "string" ? provider.settings.from_email : "";
  const domain = fromEmail.includes("@") ? fromEmail.split("@").pop()?.toLowerCase() : null;
  const endpoint = typeof provider.settings?.health_endpoint === "string" ? provider.settings.health_endpoint : "";
  if (!domain || !endpoint.startsWith("/") || endpoint.startsWith("//")) return json(422, { error: "Email provider health contract or sender address is not configured." });
  let base: URL;
  try {
    base = new URL(provider.base_url);
    if (base.protocol !== "https:" || base.username || base.password) throw new Error("unsafe_base_url");
  } catch {
    return json(422, { error: "Resend base URL is invalid." });
  }
  let response: Response;
  try {
    response = await fetch(new URL(endpoint, base), {
      method: "GET",
      headers: { Authorization: "Bearer " + provider.credential, Accept: "application/json" },
      redirect: "error",
      signal: AbortSignal.timeout(12000),
    });
  } catch {
    await admin.from("service_provider_bindings").update({ health_status: "unhealthy", health_checked_at: new Date().toISOString(), health_error: "resend_health_probe_failed" })
      .eq("id", provider.id);
    return json(503, { error: "Resend health probe failed." });
  }
  if (!response.ok) {
    await admin.from("service_provider_bindings").update({
      health_status: "unhealthy",
      health_checked_at: new Date().toISOString(),
      health_error: "resend_api_http_" + response.status,
    }).eq("id", provider.id);
    return json(503, { error: "Email provider rejected the health probe or credential.", httpStatus: response.status });
  }
  const payload = await response.json().catch(() => null);
  const successPath = typeof provider.settings?.health_success_path === "string" ? provider.settings.health_success_path : "data";
  const domainPath = typeof provider.settings?.health_domain_path === "string" ? provider.settings.health_domain_path : "name";
  const statusPath = typeof provider.settings?.health_domain_status_path === "string" ? provider.settings.health_domain_status_path : "status";
  const sendingPath = typeof provider.settings?.health_sending_path === "string" ? provider.settings.health_sending_path : "";
  const readPath = (value: unknown, path: string): unknown => path.split(".").reduce<unknown>((current, key) => {
    if (current !== null && typeof current === "object" && !Array.isArray(current)) return (current as Record<string, unknown>)[key];
    return undefined;
  }, value);
  const list = readPath(payload, successPath);
  const matching = Array.isArray(list) ? list.find((item: unknown) => String(readPath(item, domainPath) ?? "").toLowerCase() === domain) : null;
  const domainVerified = matching !== null && readPath(matching, statusPath) === "verified";
  const sendingEnabled = sendingPath ? matching !== null && readPath(matching, sendingPath) === "enabled" : domainVerified;
  const healthy = response.ok && domainVerified && sendingEnabled;
  await admin.from("service_provider_bindings").update({
    health_status: healthy ? "healthy" : "unhealthy",
    health_checked_at: new Date().toISOString(),
    health_error: healthy ? null : "resend_domain_not_verified_or_sending_disabled",
  }).eq("id", provider.id);
  if (!healthy) return json(503, { error: "Resend API responded, but the configured sender domain is not verified and sending-enabled.", httpStatus: response.status, domainVerified, sendingEnabled });
  return json(200, { success: true, provider: provider.provider_key, mode: provider.is_live ? "live" : "test", domainVerified, sendingEnabled });
});
