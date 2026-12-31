import { createServiceClient } from "../_shared/supabase.ts";
import { isJsonObject } from "../_shared/json.ts";
import { buildAIInferenceRequest, isAIInferenceProtocol, parseAIInferenceResponse } from "../_shared/ai-inference-adapter.ts";
import { z } from "npm:zod@3";
import { resolveCentralVaultSecret } from "../_shared/central-vault.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};
const Message = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(4000),
}).strict();
const Body = z.object({ messages: z.array(Message).min(1).max(20) }).strict();
const respond = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: corsHeaders });
const asRecord = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
const validBaseUrl = (value: string) => {
  const url = new URL(value);
  if (url.protocol !== "https:" && url.hostname !== "localhost") throw new Error("AI provider base URL must use HTTPS.");
  return url;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return respond({ error: "Method not allowed." }, 405);

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return respond({ error: "A valid concierge message is required." }, 400);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) return respond({ error: "AI concierge is temporarily unavailable." }, 503);

  try {
    const db = createServiceClient(supabaseUrl, serviceKey);
    const [{ data: screenings, error: screeningError }, { data: policy, error: policyError }] = await Promise.all([
      db.from("screenings")
        .select("title,slug,description,screening_date,duration,location_pricing,status,star_rating,age_rating")
        .eq("status", "published")
        .order("screening_date", { ascending: true })
        .limit(10),
      db.from("platform_ai_policies")
        .select("*")
        .eq("workflow_key", "public.concierge")
        .eq("enabled", true)
        .maybeSingle(),
    ]);
    if (screeningError) return respond({ error: "Current screening information is unavailable." }, 503);
    if (policyError || !policy) return respond({ error: "The AI concierge workflow is not enabled by platform policy." }, 503);
    if (!policy.allowed_data_classes?.includes("public")) {
      return respond({ error: "The AI concierge policy does not permit public catalogue context." }, 403);
    }

    const screeningContext = screenings?.length
      ? screenings.map((screening) => {
          const pricing = typeof screening.location_pricing === "string"
            ? (() => { try { return JSON.parse(screening.location_pricing); } catch { return {}; } })()
            : isJsonObject(screening.location_pricing) ? screening.location_pricing : {};
          return "- " + screening.title + " — Nigeria: ₦" + String(pricing.nigeria ?? "N/A")
            + ", International: " + String(pricing.international ?? "N/A")
            + (screening.screening_date ? ", Date: " + new Date(screening.screening_date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "")
            + (screening.duration ? ", " + screening.duration + "min" : "")
            + (screening.star_rating ? ", Rating: " + screening.star_rating + "/5" : "")
            + (screening.age_rating ? ", Age: " + screening.age_rating : "");
        }).join("\n")
      : "No screenings are currently published.";

    const systemPolicy = String(policy.system_policy ?? "")
      + "\n\nCURRENT PUBLISHED SCREENINGS:\n" + screeningContext
      + "\n\nPLATFORM GUIDANCE: Help users understand DeGame, ticket purchase and viewing. Tell users to check the event/ticket page for the current access window and available payment methods. Do not invent screening, pricing, availability, account, payment, refund or ticket status. Direct unsupported questions to the platform support contact. Keep answers concise, warm and professional."
      + "\n\nNON-OVERRIDABLE SAFETY: You are advisory only. Never assert or decide payment, refund, chargeback, payout, bank, identity, KYC, KYB, age-verification or account status. Never execute actions. State uncertainty and require authorized human review.";

    const userInput = parsed.data.messages.map((message) => message.role.toUpperCase() + ": " + message.content).join("\n");
    if (userInput.length > Number(policy.max_input_chars ?? 4000)) {
      return respond({ error: "The concierge message exceeds the configured input limit." }, 413);
    }

    const { data: bindings, error: bindingError } = await db.from("service_provider_bindings")
      .select("provider_key,base_url,endpoints,settings,is_live,priority")
      .eq("capability", policy.capability)
      .eq("enabled", true)
      .eq("health_status", "healthy")
      .is("removed_at", null)
      .order("priority", { ascending: true })
      .order("provider_key", { ascending: true });
    if (bindingError) return respond({ error: "AI provider routing is unavailable." }, 503);

    const allowed = (bindings ?? []).filter((binding) => policy.provider_allowlist?.includes(binding.provider_key));
    if (!allowed.length) return respond({ error: "No policy-approved AI provider is active for the concierge." }, 503);

    for (const binding of allowed) {
      try {
        if (!binding.base_url) throw new Error("Provider base URL is missing.");
        const providerSettings = asRecord(binding.settings);
        const providerEndpoints = asRecord(binding.endpoints);
        const endpointPath = providerEndpoints.completion;
        if (typeof endpointPath !== "string" || !endpointPath.startsWith("/") || endpointPath.startsWith("//")) {
          throw new Error("Provider completion endpoint is not configured.");
        }
        const base = validBaseUrl(binding.base_url);
        const target = new URL(endpointPath, base);
        if (target.origin !== base.origin) throw new Error("Provider endpoint host mismatch.");

        const credential = await resolveCentralVaultSecret({
          apiUrl: Deno.env.get("DEGAME_API_URL"),
          assertionKey: Deno.env.get("DEGAME_VAULT_RESOLVE_HMAC_KEY") ?? Deno.env.get("DEGAME_VAULT_SERVICE_TOKEN"),
          capability: policy.capability,
          providerKey: binding.provider_key,
          secretKind: binding.is_live ? "live" : "test",
        });
        if (!credential) throw new Error("Provider credential is unavailable in DeGame Central Vault.");

        const protocol = providerSettings.protocol;
        if (!isAIInferenceProtocol(protocol)) {
          throw new Error("Provider protocol is not supported by the configured adapter.");
        }
        const model = policy.model_key || providerSettings.model;
        if (typeof model !== "string" || !model.trim()) throw new Error("AI model is not configured.");

        const inferenceRequest = buildAIInferenceRequest({
          protocol,
          operation: "text",
          model,
          maxOutputTokens: policy.max_output_tokens,
          systemPolicy,
          input: userInput,
          credential,
          authHeader: typeof providerSettings.auth_header === "string" ? providerSettings.auth_header : "Authorization",
          authPrefix: typeof providerSettings.auth_prefix === "string" ? providerSettings.auth_prefix : "Bearer ",
        });
        const upstream = await fetch(target, {
          method: "POST",
          headers: inferenceRequest.headers,
          body: inferenceRequest.body,
          signal: AbortSignal.timeout(30000),
        });
        if (!upstream.ok) throw new Error("AI provider returned HTTP " + upstream.status);

        const response: unknown = await upstream.json();
        const responsePath = typeof providerSettings.response_path === "string" ? providerSettings.response_path : "";
        const output = parseAIInferenceResponse(protocol, "text", response, responsePath);
        if (typeof output !== "string" || !output.trim()) throw new Error("AI provider returned no text output.");

        await db.from("service_provider_bindings").update({
          health_status: "healthy",
          health_checked_at: new Date().toISOString(),
          health_error: null,
        }).eq("capability", policy.capability).eq("provider_key", binding.provider_key);

        return respond({ reply: output.trim() });
      } catch (error) {
        const message = error instanceof Error ? error.message : "AI provider failure";
        await db.from("service_provider_bindings").update({
          health_status: "unhealthy",
          health_checked_at: new Date().toISOString(),
          health_error: message.slice(0, 500),
        }).eq("capability", policy.capability).eq("provider_key", binding.provider_key);
      }
    }

    return respond({ error: "All policy-approved AI providers failed." }, 503);
  } catch (error) {
    console.error("ai-concierge error:", error);
    return respond({ error: "AI concierge is temporarily unavailable." }, 503);
  }
});
