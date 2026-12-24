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
    capability === "payments" || capability === "live_streaming" || capability === "media_transcoder" || capability === "domain_ssl" || ¶»§q«^