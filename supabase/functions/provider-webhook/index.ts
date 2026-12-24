import { createClient } from "npm:@supabase/supabase-js@2";
import { SERVICE_PROVIDER_CAPABILITIES } from "../_shared/service-provider-fabric.ts";
import {
  isProviderWebhookConfig,
  normalizeProviderWebhookEvent,
  sha256Hex,
  verifyProviderWebhookSignature,
} from "../_shared/provider-webhook.ts";

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

Deno.serve(async request => {
  if (request.method !== "POST") return json(405, { error: "Method not allowed" });

  const segments = new URL(request.url).pathname.split("/").filter(Boolean);
  const routeIndex = segments.lastIndexOf("provider-webhook");
  if (routeIndex < 0 || segments.length !== routeIndex + 3) return json(404, { error: "Not found" });
  const capability = segments[routeIndex + 1];
  const providerKey = segments[routeIndex + 2];
  const handledCapabilities = ["email", "push", "identity", "bank_verification", "analytics"] as const;
  if (!(SERVICE_PROVIDER_CAPABILITIES as readonly string[]).includes(capability) ||
    !(handledCapabilities as readonly string[]).includes(capability) ||
    capability === "payments" || capability === "live_streaming" || capability === "media_transcoder" || capability === "domain_ssl" || !/^[a-z][a-z0-9_-]{1,63}$/.test(providerKey)) {
    return json(404, { error: "Not found" });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) return json(503, { error: "Webhook unavailable" });

  const bodyBytes = new Uint8Array(await request.arrayBuffer());
  if (bodyBytes.byteLength === 0 || bodyBytes.byteLength > 1024 * 1024) {
    return json(bodyBytes.byteLength > 1024 * 1024 ? 413 : 400, { error: "Invalid webhook body" });
  }
  let rawBody: string;
  try {
    rawBody = new TextDecoder("utf-8", { fatal: true }).decode(bodyBytes);
  } catch {
    return json(400, { error: "Invalid webhook body encoding" });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return json(400, { error: "Invalid JSON payload" });
  }
  if (!isRecord(payload)) return json(400, { error: "Invalid event payload" });

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: providers, error: providerError } = await admin.rpc("get_service_provider_webhook_config" as never, {
    p_capability: capability,
    p_provider_key: providerKey,
  } as never);
  if (providerError || !Array.isArray(providers)) return json(503, { error: "Provider configuration unavailable" });

  const provider = (providers as Record<string, unknown>[]).find(row => row.provider_key === providerKey);
  if (!provider || typeof provider.webhook_secret !== "string" || !provider.webhook_secret) {
    return json(404, { error: "Webhook provider not configured" });
  }
  const settings = isRecord(provider.settings) ? provider.settings : {};
  const webhookSettings = settings.webhook;
  if (!isRecord(webhookSettings) || !isProviderWebhookConfig(webhookSettings)) {
    return json(503, { error: "Webhook verification is not configured" });
  }

  const verified = await verifyProviderWebhookSignature({
    rawBody,
    headers: request.headers,
    secret: provider.webhook_secret,
    config: webhookSettings.signature,
  });
  if (!verified) return json(401, { error: "Invalid webhook signature" });

  const normalized = normalizeProviderWebhookEvent(payload, webhookSettings, verified);
  if (!normalized) return json(400, { error: "Stable event identity and type are required" });

  const payloadHash = await sha256Hex(rawBody);
  const { data: receipt, error: receiptError } = await admin.rpc(
    "record_provider_webhook_event" as never,
    {
      p_capability: capability,
      p_provider_key: providerKey,
      p_provider_event_id: normalized.eventId,
      p_event_type: normalized.eventType,
      p_occurred_at: normalized.occurredAt,
      p_payload_sha256: payloadHash,
      p_event_payload: payload,
    } as never,
  ) as unknown as {
    data: Array<{ event_id: string; duplicate: boolean }> | null;
    error: { message?: string } | null;
  };

  if (receiptError || !receipt?.[0]?.event_id) {
    return json(503, { error: "Webhook receipt could not be recorded" });
  }

  return json(202, {
    accepted: true,
    duplicate: receipt[0].duplicate,
    receipt_id: receipt[0].event_id,
  });
});
