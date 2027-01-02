import { createClient } from "npm:@supabase/supabase-js@2";
import { defaultCorsHeaders as corsHeaders } from "../_shared/cors.ts";
import { z } from "npm:zod@3";
import { resolveRuntimeApiBase } from "../_shared/runtime-api-config.ts";
import { isPaymentCheckoutAdapterKey } from "../_shared/payment-checkout-adapter.ts";
import { isPaymentProtocolAdapterKey, isPaymentSignatureAlgorithm } from "../_shared/payment-verification-adapter.ts";
import { isPaymentRefundAdapterKey } from "../_shared/payment-refund-adapter.ts";
import { isEmailDeliveryAdapterKey } from "../_shared/email-delivery-adapter.ts";
import { isAIEmbeddingProtocol, isAIInferenceProtocol } from "../_shared/ai-inference-adapter.ts";
import { isObjectStorageAdapterKey } from "../_shared/s3-compatible-storage-adapter.ts";
import { isSafeProviderBaseUrl, probeProviderHealth } from "../_shared/provider-health-adapter.ts";

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("list") }),
  z.object({ action: z.literal("vault_diagnostics") }),
  z.object({ action: z.literal("vault_self_test") }),
  z.object({ action: z.literal("send_test_email"), recipient: z.string().trim().email().max(254) }),
  z.object({ action: z.literal("rollback"), capability: z.enum(["payments","identity","bank_verification","video_delivery","email","live_streaming","fx_rates","storage","cdn","drm","sms","push","geolocation","analytics","ai_text","ai_moderation","ai_embeddings","dns_resolution","domain_ssl","media_storage","media_scanner","media_transcoder","live_destinations","live_relay"]), providerKey: z.string().regex(/^[a-z][a-z0-9_-]{1,63}$/), secretKind: z.enum(["test", "live"]), targetVersion: z.number().int().positive().optional(), reason: z.string().trim().min(1).max(500).default("admin_rollback") }),
  z.object({ action: z.enum(["enable", "disable", "drain"]), capability: z.enum(["payments","identity","bank_verification","video_delivery","email","live_streaming","fx_rates","storage","cdn","drm","sms","push","geolocation","analytics","ai_text","ai_moderation","ai_embeddings","dns_resolution","domain_ssl","media_storage","media_scanner","media_transcoder","live_destinations","live_relay"]), providerKey: z.string().regex(/^[a-z][a-z0-9_-]{1,63}$/) }),
  z.object({ action: z.literal("test"), capability: z.enum(["payments","identity","bank_verification","video_delivery","email","live_streaming","fx_rates","storage","cdn","drm","sms","push","geolocation","analytics","ai_text","ai_moderation","ai_embeddings","dns_resolution","domain_ssl","media_storage","media_scanner","media_transcoder","live_destinations","live_relay"]), providerKey: z.string().regex(/^[a-z][a-z0-9_-]{1,63}$/) }),
  z.object({
    action: z.literal("configure"),
    capability: z.enum(["payments","identity","bank_verification","video_delivery","email","live_streaming","fx_rates","storage","cdn","drm","sms","push","geolocation","analytics","ai_text","ai_moderation","ai_embeddings","dns_resolution","domain_ssl","media_storage","media_scanner","media_transcoder","live_destinations","live_relay"]),
    providerKey: z.string().regex(/^[a-z][a-z0-9_-]{1,63}$/),
    enabled: z.boolean(),
    live: z.boolean(),
    priority: z.number().int().min(0).max(10000).default(100),
    baseUrl: z.string().url().refine(isSafeProviderBaseUrl),
    endpoints: z.record(z.string(), z.unknown()).default({}),
    settings: z.record(z.string(), z.unknown()).default({}),
    testCredential: z.string().max(10000).optional(),
    liveCredential: z.string().max(10000).optional(),
    testWebhookSecret: z.string().max(10000).optional(),
    liveWebhookSecret: z.string().max(10000).optional(),
  }),
  z.object({
    action: z.literal("remove"),
    capability: z.enum(["payments","identity","bank_verification","video_delivery","email","live_streaming","fx_rates","storage","cdn","drm","sms","push","geolocation","analytics","ai_text","ai_moderation","ai_embeddings","dns_resolution","domain_ssl","media_storage","media_scanner","media_transcoder","live_destinations","live_relay"]),
    providerKey: z.string().regex(/^[a-z][a-z0-9_-]{1,63}$/),
  }),
]);

async function centralVaultRequest(req: Request, payload: Record<string, unknown>, apiBase: string | null, configurationError: string) {
  if (!apiBase) return { ok: false, status: 503, error: configurationError, data: null as Record<string, unknown> | null };
  try {
    const response = await fetch(new URL("/api/admin/providers/vault", apiBase), {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: req.headers.get("Authorization") ?? "",
      },
      body: JSON.stringify(payload),
    });
    const data = await response.json().catch(() => null) as Record<string, unknown> | null;
    return { ok: response.ok, status: response.status, data };
  } catch {
    return { ok: false, status: 503, data: null };
  }
}
const healthDiagnostic=(status:number)=>status===400?"Provider rejected the health request; check API-key scope and the configured health endpoint.":status===401||status===403?"Provider authentication failed; replace the Vault credential or grant domain-read access.":status===404?"Configured provider health endpoint was not found.":status===429?"Provider rate-limited the health check.":status>=500?"Provider health service is unavailable.":status===200?"HTTP 200 received, but the response did not match the configured health contract.":"Provider health request returned HTTP "+status+".";
const sanitizeResponse = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(sanitizeResponse);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value as Record<string, unknown>)
    .filter(([key]) => key === "secretVersions"
      || /(?:_secret_ref|_webhook_ref|vault_ref|secret_version|credential_version|has[A-Z].*(?:Secret|Credential)|version)$/i.test(key)
      || !/(?:secret|token|password|credential|api.?key|private.?key|authorization)/i.test(key))
    .map(([key, item]) => [key, sanitizeResponse(item)]));
};
const json = (body: unknown, status=200) => new Response(JSON.stringify(sanitizeResponse(body)), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json" },
});
const sanitizeSettings=(value:unknown):unknown=>{
  if(Array.isArray(value))return value.map(sanitizeSettings);
  if(!value||typeof value!=="object")return value;
  return Object.fromEntries(Object.entries(value as Record<string,unknown>)
    .filter(([key])=>!/(secret|token|password|credential|api.?key|private.?key|authorization)/i.test(key))
    .map(([key,item])=>[key,sanitizeSettings(item)]));
};
const healthContract=(settings:Record<string,unknown>)=>{
  const value=settings.health_success_value;
  const type=settings.health_success_type;
  return {
    ...(typeof settings.health_success_path==="string"?{successPath:settings.health_success_path}:{}),
    ...(typeof value==="string"||typeof value==="number"||typeof value==="boolean"?{successValue:value}:{}),
    ...(typeof type==="string"&&["boolean","string","number","array","object"].includes(type)
      ?{successType:type as "boolean"|"string"|"number"|"array"|"object"}:{}),
  };
};

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." },405);
  const url=Deno.env.get("SUPABASE_URL"), anon=Deno.env.get("SUPABASE_ANON_KEY"), service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const authorization=req.headers.get("Authorization");
  if(!url||!anon||!service||!authorization?.startsWith("Bearer ")) return json({error:"Provider control unavailable."},503);
  const caller=createClient(url,anon,{global:{headers:{Authorization:authorization}},auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user},error:authError}=await caller.auth.getUser();
  if(authError||!user)return json({error:"Authentication required."},401);
  const parsed=schema.safeParse(await req.json().catch(()=>null));
  if(!parsed.success)return json({error:"Invalid provider control request.",details:parsed.error.flatten()},400);
  const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:adminRole,error:roleError}=await admin.from("user_roles").select("user_id")
    .eq("user_id",user.id).eq("role","super_admin").maybeSingle();
  if(roleError||!adminRole)return json({error:"Super administrator access required."},403);
  let runtimeApiBase: string | null | undefined;
  let runtimeApiError = "MISSING_DEGAME_API_URL";
  const getRuntimeApiBase = async (): Promise<string | null> => {
    if (runtimeApiBase !== undefined) return runtimeApiBase;
    const environmentValue = Deno.env.get("DEGAME_API_URL") ?? Deno.env.get("DEGAME_CANONICAL_RUNTIME_URL");
    if (environmentValue?.trim()) {
      const resolved = resolveRuntimeApiBase(environmentValue, null);
      runtimeApiBase = resolved.ok ? resolved.url : null;
      runtimeApiError = resolved.ok ? "" : "INVALID_DEGAME_API_URL";
      return runtimeApiBase;
    }
    const { data: runtimeSetting, error: runtimeSettingError } = await admin.from("platform_settings")
      .select("setting_value").eq("setting_key", "degame_api_endpoint").eq("is_public", false).maybeSingle();
    if (runtimeSettingError) {
      runtimeApiBase = null;
      runtimeApiError = "RUNTIME_ENDPOINT_CONFIG_UNAVAILABLE";
      return null;
    }
    const resolved = resolveRuntimeApiBase(null, runtimeSetting?.setting_value);
    runtimeApiBase = resolved.ok ? resolved.url : null;
    runtimeApiError = resolved.ok ? "" : resolved.reason === "invalid" ? "INVALID_DEGAME_API_URL" : "MISSING_DEGAME_API_URL";
    return runtimeApiBase;
  };
  const vaultRequest = async (payload: Record<string, unknown>) =>
    centralVaultRequest(req, payload, await getRuntimeApiBase(), runtimeApiError);
  const p=parsed.data;
  if (p.action === "vault_diagnostics") {
    const apiBase = await getRuntimeApiBase();
    const vaultAssertionKeyConfigured = Boolean(Deno.env.get("DEGAME_VAULT_RESOLVE_HMAC_KEY")?.trim() || Deno.env.get("DEGAME_VAULT_SERVICE_TOKEN")?.trim());
    if (!apiBase) return json({ error: runtimeApiError, apiUrl: "MISSING", vaultAssertionKey: (Deno.env.get("DEGAME_VAULT_RESOLVE_HMAC_KEY") ?? Deno.env.get("DEGAME_VAULT_SERVICE_TOKEN")) ? "PRESENT" : "MISSING", diagnosticsReachable: false }, 503);
    const runtime = await vaultRequest({ action: "diagnostics" });
    if (!runtime.ok) return json({ error: runtime.error ?? `VAULT_DIAGNOSTICS_FAILED_${runtime.status}`, apiUrl: "PRESENT", vaultAssertionKey: vaultAssertionKeyConfigured ? "PRESENT" : "MISSING", diagnosticsReachable: false }, runtime.status);
    return json({
      apiUrl: "PRESENT",
      vaultAssertionKey: vaultAssertionKeyConfigured ? "PRESENT" : "MISSING",
      secretStoreAdapter: runtime.data?.secretStoreAdapter ?? "MISSING",
      secretStoreConfigured: runtime.data?.secretStoreConfigured ?? "MISSING",
      encryptionKey: runtime.data?.encryptionKey ?? "MISSING",
      diagnosticsReachable: true,
    });
  }
  if (p.action === "vault_self_test" || p.action === "send_test_email") {
    const apiBase = await getRuntimeApiBase();
    if (!apiBase) {
      return json({ success: false, stage: "configuration", error: runtimeApiError }, 503);
    }
    const capability = "admin_vault_self_test";
    const providerKey = "diagnostics";
    const secret = `degame-vault-self-test-${crypto.randomUUID()}`;
    let saved = false;
    let cleanupNeeded = false;
    let resolved = false;
    let deleted = false;
    let unauthenticatedStatus = 0;
    let error = "";
    try {
      cleanupNeeded = true;
      const save = await vaultRequest({ action: "save", capability, providerKey, secretKind: "test", secret });
      if (!save.ok) throw new Error(`save_failed_${save.status}`);
      saved = true;
      const resolve = await vaultRequest({ action: "resolve", capability, providerKey, secretKind: "test" });
      if (!resolve.ok || resolve.data?.secret !== secret) throw new Error(`resolve_failed_${resolve.status}`);
      resolved = true;
    } catch (cause) {
      error = cause instanceof Error ? cause.message : "vault_self_test_failed";
    } finally {
      if (cleanupNeeded) {
        let remove = await vaultRequest({ action: "delete", capability, providerKey, secretKind: "test" });
        if (!remove.ok) remove = await vaultRequest({ action: "delete", capability, providerKey, secretKind: "test" });
        deleted = remove.ok;
        if (!remove.ok && !error) error = `delete_failed_${remove.status}`;
      }
    }
    try {
      const unauth = await fetch(new URL("/api/admin/providers/vault", apiBase), {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "list", capability, providerKey, secretKind: "test" }),
      });
      unauthenticatedStatus = unauth.status;
    } catch { unauthenticatedStatus = 0; }
    const passed = saved && resolved && deleted && unauthenticatedStatus === 401 && !error;
    if (p.action === "vault_self_test") {
      return json({ success: passed, stages: { save: saved, resolve: resolved, delete: deleted, unauthenticated: unauthenticatedStatus === 401 }, unauthenticatedStatus, error: error || undefined }, passed ? 200 : 502);
    }
    if (!passed) return json({ success: false, stage: "vault_self_test", error: error || "Vault self-test or unauthenticated access check failed." }, 409);
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceKey) return json({ success: false, error: "Email dispatch service configuration is missing." }, 503);
    const response = await fetch(new URL("/functions/v1/dispatch-email", supabaseUrl), {
      method: "POST",
      headers: {
        "content-type": "application/json", authorization: `Bearer ${serviceKey}`, apikey: serviceKey,
        "x-degame-api-base": apiBase,
        "x-degame-admin-authorization": req.headers.get("Authorization") ?? "",
      },
      body: JSON.stringify({ messages: [{
        to: p.recipient,
        subject: "DeGame email delivery verification",
        text: "This is a one-time verification message from DeGame Admin.",
        html: "<p>This is a one-time verification message from DeGame Admin.</p>",
        idempotencyKey: `degame-admin-test-${crypto.randomUUID()}`,
      }] }),
    });
    const delivery = await response.json().catch(() => null) as Record<string, unknown> | null;
    return json({ success: response.ok, vaultSelfTest: "PASS", delivery: response.ok ? "ACCEPTED" : "FAILED", error: response.ok ? undefined : delivery?.error ?? "Email dispatch failed." }, response.ok ? 200 : 502);
  }
  if (p.action === "rollback") {
    const result = await vaultRequest({ action: "rollback", capability: p.capability, providerKey: p.providerKey, secretKind: p.secretKind, targetVersion: p.targetVersion });
    if (!result.ok) return json({ error: "Provider credential rollback failed in Central Vault." }, result.status);
    return json(result.data ?? { ok: false }, 200);
  }
  if (p.action === "enable" || p.action === "disable" || p.action === "drain") {
    const patch = p.action === "enable"
      ? { enabled: true, health_status: "unknown", health_error: null }
      : p.action === "drain"
        ? { enabled: false, health_status: "draining" }
        : { enabled: false, health_status: "disabled" };
    const { data, error } = await admin.from("service_provider_bindings")
      .update({ ...patch, updated_at: new Date().toISOString(), updated_by: user.id })
      .eq("capability", p.capability).eq("provider_key", p.providerKey)
      .is("removed_at", null)
      .select("id,capability,provider_key,enabled,health_status,updated_at")
      .maybeSingle();
    if (error) return json({ error: "Provider state update failed." }, 400);
    if (!data) return json({ error: "Provider binding not found." }, 404);
    return json({ ok: true, action: p.action, provider: data });
  }
  if ((p.action === "remove" || p.action === "configure") && p.capability === "live_relay" && (p.action === "remove" || !p.enabled || !p.live)) {
    const active = await admin.from("live_destination_session_targets").select("id", { count: "exact", head: true })
      .eq("relay_provider_key", p.providerKey).not("relay_id", "is", null);
    if (active.error) return json({ error: "Could not verify active relay usage; provider change is blocked." }, 503);
    if ((active.count ?? 0) > 0) return json({ error: "Stop all active simulcast relays before disabling or removing this provider." }, 409);
  }
  if(p.action==="configure"&&p.enabled){
    const endpoint=(key:string)=>typeof p.endpoints[key]==="string"&&(p.endpoints[key] as string).startsWith("/")&&!(p.endpoints[key] as string).startsWith("//");
    const adapter=String(p.settings.adapter??p.providerKey).toLowerCase();
    if(p.capability==="payments"){
      const currencies: unknown[] = Array.isArray(p.settings.supported_currencies) ? p.settings.supported_currencies : [];
      const origins: unknown[] = Array.isArray(p.settings.allowed_checkout_origins) ? p.settings.allowed_checkout_origins : [];
      if(!endpoint("checkout_initialize")||!endpoint("payment_verify")||!endpoint("refund")||!Array.isArray(currencies)||currencies.length===0||currencies.some((value: unknown)=>typeof value!=="string"||!/^[A-Z]{3}$/.test(value))||!Array.isArray(origins)||origins.length===0||origins.some((value: unknown)=>{if(typeof value!=="string")return true;try{const u=new URL(value);return u.protocol!=="https:"||u.origin!==value;}catch{return true;}}))
        return json({error:"Payment adapters require checkout_initialize, payment_verify and refund endpoints, ISO supported_currencies, and HTTPS allowed_checkout_origins."},400);
      const checkoutAdapter=p.settings.checkout_adapter??adapter;
      const verificationAdapter=p.settings.verification_adapter??adapter;
      const refundAdapter=p.settings.refund_adapter??adapter;
      const webhookAdapter=p.settings.webhook_adapter??adapter;
      if(!isPaymentCheckoutAdapterKey(checkoutAdapter)||!isPaymentProtocolAdapterKey(verificationAdapter)
        ||!isPaymentRefundAdapterKey(refundAdapter)||!isPaymentProtocolAdapterKey(webhookAdapter))
        return json({error:"One or more payment operation adapters are not registered."},400);
      if(p.settings.signature_algorithm!==undefined&&!isPaymentSignatureAlgorithm(p.settings.signature_algorithm))
        return json({error:"The configured payment signature adapter is not registered."},400);
    }
    if(p.capability==="email"){
      const sender=String(p.settings.from_email??"");
      if(!endpoint("send_email")||!/^\S+@\S+\.\S+$/.test(sender)||!isEmailDeliveryAdapterKey(adapter))
        return json({error:"Email delivery requires send_email, a verified sender, and a registered delivery adapter."},400);
    }
    if(p.capability==="dns_resolution"&&!endpoint("resolve"))return json({error:"DNS resolution adapters require a relative resolve endpoint."},400);
    if(p.capability==="domain_ssl"&&!endpoint("add_domain"))return json({error:"SSL adapters require a relative add_domain endpoint."},400);
    if(p.capability==="fx_rates"&&!endpoint("rates"))return json({error:"FX adapters require a relative rates endpoint."},400);
    if(p.capability==="live_streaming"&&(!endpoint("create_live")||!endpoint("stop_live")))return json({error:"Live streaming adapters require create_live and stop_live endpoints."},400);
    if(p.capability==="live_destinations"){
      const oauthUrl=(key:string)=>typeof p.settings[key]==="string"&&(()=>{try{const u=new URL(p.settings[key] as string);return u.protocol==="https:"&&!u.username&&!u.password&&!u.hash;}catch{return false;}})();
      const scopes=p.settings.oauth_scopes;
      const ingestUrlConfigured = typeof p.settings.destination_ingest_url_path === "string" && !!p.settings.destination_ingest_url_path.trim()
        || typeof p.settings.destination_ingest_url === "string" && (() => {
          try { const u = new URL(p.settings.destination_ingest_url as string); return ["rtmp:", "rtmps:", "https:"].includes(u.protocol) && !u.username && !u.password && !u.hash; }
          catch { return false; }
        })();
      if(!oauthUrl("oauth_authorization_url")||!oauthUrl("oauth_token_url")||!oauthUrl("oauth_redirect_uri")||!oauthUrl("oauth_identity_url")||typeof p.settings.oauth_identity_id_path!=="string"||!p.settings.oauth_identity_id_path.trim()||typeof p.settings.oauth_client_id!=="string"||!p.settings.oauth_client_id.trim()||!Array.isArray(scopes)||scopes.length===0||scopes.some((v:unknown)=>typeof v!=="string"||!v.trim())||!endpoint("create_destination")||!endpoint("destination_health")||!endpoint("destination_status")||(!(typeof p.settings.destination_id_path==="string"&&p.settings.destination_id_path.trim())&&p.settings.destination_id_source!=="external_account")||typeof p.settings.destination_status_path!=="string"||!p.settings.destination_status_path.trim()||typeof p.settings.destination_stream_key_path!=="string"||!p.settings.destination_stream_key_path.trim()||!ingestUrlConfigured)return json({error:"Live destination providers require HTTPS OAuth URLs, identity/destination response mappings, stream-key and ingest-URL mappings, a client ID, explicit scopes, and create/health/status operations."},400);
      if(!["client_secret_post","client_secret_basic","none"].includes(String(p.settings.oauth_token_auth_method)))return json({error:"Live destination OAuth token authentication must be explicitly configured."},400);
      for(const optionalUrl of ["oauth_revoke_url","oauth_success_redirect_url","oauth_error_redirect_url"]){if(p.settings[optionalUrl]!==undefined&&!oauthUrl(optionalUrl))return json({error:optionalUrl+" must be an HTTPS URL."},400);}
      if(p.settings.oauth_revoke_auth_method!==undefined&&!["client_secret_post","client_secret_basic","none"].includes(String(p.settings.oauth_revoke_auth_method)))return json({error:"Unsupported OAuth revocation authentication method."},400);
    }
    if(p.capability==="live_relay"){
      const activeStatuses=p.settings.relay_active_status_values;
      if(!endpoint("health_check")||!endpoint("start_relay")||!endpoint("stop_relay")||!endpoint("relay_status")||typeof p.settings.relay_id_path!=="string"||!p.settings.relay_id_path.trim()||typeof p.settings.relay_status_path!=="string"||!p.settings.relay_status_path.trim()||!Array.isArray(activeStatuses)||activeStatuses.length===0||activeStatuses.some((v:unknown)=>typeof v!=="string"||!v.trim())||!Array.isArray(p.settings.relay_stopped_status_values)||p.settings.relay_stopped_status_values.length===0||p.settings.relay_stopped_status_values.some((v:unknown)=>typeof v!=="string"||!v.trim()))return json({error:"Simulcast relay providers require health_check, start_relay, stop_relay and relay_status operations, response field paths, and explicit active and stopped status values."},400);
    }
    if(p.capability==="identity"&&!endpoint("verify"))return json({error:"Identity adapters require a verify endpoint."},400);
    if(p.capability==="bank_verification"&&!endpoint("verify"))return json({error:"Bank verification adapters require a verify endpoint."},400);
    if(p.capability==="video_delivery"&&!endpoint("playback_authorize"))return json({error:"Video delivery adapters require a playback_authorize endpoint."},400);
    if(p.capability==="storage"&&(!isObjectStorageAdapterKey(adapter)||!endpoint("upload_init")||!endpoint("upload_complete")||!endpoint("signed_url")||!endpoint("delete")))return json({error:"The configured object storage adapter is not registered or its required endpoints are missing."},400);
    if(p.capability==="media_storage"&&(!isObjectStorageAdapterKey(adapter)||!endpoint("upload_init")||!endpoint("upload_complete")||!endpoint("signed_url")||!endpoint("delete")))return json({error:"Media storage requires a registered object-storage adapter and upload_init, upload_complete, signed_url and delete endpoints."},400);
    if(p.capability==="media_scanner"&&!endpoint("scan"))return json({error:"Media scanner providers require a scan endpoint."},400);
    if(p.capability==="media_transcoder"&&!endpoint("transcode"))return json({error:"Media transcoder providers require a transcode endpoint."},400);
    if(p.capability==="cdn"&&(!endpoint("signed_url")||!endpoint("purge")))return json({error:"CDN adapters require signed_url and purge endpoints."},400);
    if(p.capability==="drm"&&!endpoint("license"))return json({error:"DRM adapters require a license endpoint."},400);
    if(p.capability==="sms"&&(!endpoint("send")||typeof p.settings.idempotency_header!=="string"||!p.settings.idempotency_header.trim()))return json({error:"SMS adapters require a send endpoint and idempotency header."},400);
    if(p.capability==="push"&&(!endpoint("send")||typeof p.settings.idempotency_header!=="string"||!p.settings.idempotency_header.trim()))return json({error:"Push adapters require a send endpoint and idempotency header."},400);
    if(p.capability==="geolocation"&&!endpoint("lookup"))return json({error:"Geolocation adapters require a lookup endpoint."},400);
    if(p.capability==="analytics"&&!endpoint("ingest"))return json({error:"Analytics adapters require an ingest endpoint."},400);
    if(p.capability==="ai_text"&&!endpoint("completion"))return json({error:"AI text adapters require a completion endpoint."},400);
    if(p.capability==="ai_moderation"&&!endpoint("completion"))return json({error:"AI moderation adapters require a completion endpoint."},400);
    if(p.capability==="ai_embeddings"&&!endpoint("embeddings"))return json({error:"AI embedding adapters require an embeddings endpoint."},400);
    if(["ai_text","ai_moderation"].includes(p.capability)&&!isAIInferenceProtocol(p.settings.protocol))return json({error:"AI text adapters require an explicit supported protocol setting."},400);
    if(p.capability==="ai_embeddings"&&!isAIEmbeddingProtocol(p.settings.protocol))return json({error:"Embedding adapters require a registered embedding protocol."},400);
  }
  if(p.action==="list"){
    const [{data,error},{data:versions,error:versionError}]=await Promise.all([
      admin.from("service_provider_bindings")
        .select("id,capability,provider_key,enabled,is_live,base_url,endpoints,settings,updated_at,removed_at,priority,health_status,health_checked_at,health_error,test_credential_secret_ref,live_credential_secret_ref,test_webhook_secret_ref,live_webhook_secret_ref,credential_secret_ref,webhook_secret_ref")
        .order("capability").order("priority").order("provider_key"),
      admin.from("service_provider_secret_versions")
        .select("id,capability,provider_key,secret_kind,version,previous_version,reason,actor_uuid,created_at,retired_at")
        .order("version",{ascending:false}),
    ]);
    if(error||versionError)return json({error:"Provider registry and Vault version metadata could not be loaded."},503);
    const versionsByProviderId = new Map((data||[]).map(row=>[
      row.id,
      (versions||[]).filter(v=>v.capability===row.capability&&v.provider_key===row.provider_key)
        .map(({id,secret_kind,version,previous_version,reason,actor_uuid,created_at,retired_at})=>({
          id,secret_kind,version,previous_version,reason,actor_uuid,created_at,retired_at,
        })),
    ]));
    return json({providers:(data||[]).map(({test_credential_secret_ref,live_credential_secret_ref,test_webhook_secret_ref,live_webhook_secret_ref,credential_secret_ref,webhook_secret_ref,...row})=>({
      ...row,settings:sanitizeSettings(row.settings),
      hasTestCredential:Boolean(test_credential_secret_ref)||Boolean(credential_secret_ref&&!row.is_live),
      hasLiveCredential:Boolean(live_credential_secret_ref)||Boolean(credential_secret_ref&&row.is_live),
      hasTestWebhookSecret:Boolean(test_webhook_secret_ref)||Boolean(webhook_secret_ref&&!row.is_live),
      hasLiveWebhookSecret:Boolean(live_webhook_secret_ref)||Boolean(webhook_secret_ref&&row.is_live),
      secretVersions:versionsByProviderId.get(row.id) ?? [],
    }))});
  }
  if(p.action==="test"){
    const [{data:binding,error:bindingError},secretResult]=await Promise.all([
      admin.from("service_provider_bindings").select("base_url,endpoints,settings,is_live").eq("capability",p.capability).eq("provider_key",p.providerKey).is("removed_at",null).maybeSingle(),
      vaultRequest({ action: "resolve", capability: p.capability, providerKey: p.providerKey, secretKind: "test" })
    ]);
    const vault = secretResult.data;
    // Sandbox tests must never exercise live credentials. The binding's base_url
    // is the selected environment endpoint; refuse testing while it is live.
    if(bindingError||!secretResult.ok||!binding||binding.is_live===true)return json({error:"Sandbox tests are blocked while this provider binding is in live mode. Switch it to test mode and configure its sandbox base URL first."},409);
    const mode="test";
    const credential=typeof vault?.secret === "string" ? vault.secret : undefined;
    const credentialRequired=binding.settings?.credential_required!==false;
    if(!binding.base_url||(credentialRequired&&!credential))return json({error:"Save the required test credential and HTTPS sandbox base URL before testing."},409);
    const healthPath=binding.endpoints?.health_check;
    if(typeof healthPath!=="string"||!healthPath.startsWith("/")||healthPath.startsWith("//"))return json({error:"Configure a relative health_check endpoint in the provider contract."},409);
    try{
      const result=await probeProviderHealth({
        baseUrl:binding.base_url,
        healthPath,
        credential,
        authHeader:typeof binding.settings?.credential_header==="string"?binding.settings.credential_header:typeof binding.settings?.auth_header==="string"?binding.settings.auth_header:"Authorization",
        authPrefix:typeof binding.settings?.credential_prefix==="string"?binding.settings.credential_prefix:typeof binding.settings?.auth_prefix==="string"?binding.settings.auth_prefix:"Bearer ",
        ...healthContract((binding.settings??{}) as Record<string,unknown>),
      });
      if(!result.healthy&&p.capability==="email"&&p.providerKey==="resend"&&result.status===401&&result.diagnosticCode==="restricted_api_key"){
        await admin.from("service_provider_bindings").update({health_status:"unknown",health_checked_at:new Date().toISOString(),health_error:"Resend send-only key scope confirmed; run an admin test send to verify delivery."}).eq("capability",p.capability).eq("provider_key",p.providerKey).is("removed_at",null);
        return json({success:true,provider:p.providerKey,capability:p.capability,mode,warning:"Resend confirmed a sending-only API key. Domain-read health checks are intentionally restricted; use Admin test-send to verify actual delivery."},200);
      }
      if(!result.healthy){
        const diagnostic=result.diagnostic?healthDiagnostic(result.status)+" "+result.diagnostic:healthDiagnostic(result.status);
        await admin.from("service_provider_bindings").update({health_status:"unhealthy",health_checked_at:new Date().toISOString(),health_error:("http_"+result.status+": "+diagnostic).slice(0,240)}).eq("capability",p.capability).eq("provider_key",p.providerKey).is("removed_at",null);
        return json({success:false,error:"HTTP "+result.status+": "+diagnostic,diagnostic,httpStatus:result.status},502);
      }
      const checkedAt=new Date().toISOString();
      await admin.from("service_provider_bindings").update({health_status:"healthy",health_checked_at:checkedAt,health_error:null}).eq("capability",p.capability).eq("provider_key",p.providerKey).is("removed_at",null);
      return json({success:true,provider:p.providerKey,capability:p.capability,mode,checkedAt});
    }catch{
      const message="Provider health endpoint did not respond.";
      await admin.from("service_provider_bindings").update({health_status:"unhealthy",health_checked_at:new Date().toISOString(),health_error:message}).eq("capability",p.capability).eq("provider_key",p.providerKey).is("removed_at",null);
      return json({success:false,error:message},502);
    }
  }
  if(p.action==="configure"&&p.live&&!p.enabled)return json({error:"Live mode requires the provider binding to be enabled."},400);
  let healthNeedsSendProbe=false;
  if(p.action==="configure"&&p.capability==="email"&&p.live&&p.enabled){
    const requiredEvents=["auth.verify_email","auth.password_reset","auth.invite","payment.receipt"];
    const {data:tests,error:testError}=await admin.from("email_delivery_attempts").select("event_key").eq("provider_key",p.providerKey).eq("status","delivered").like("idempotency_key","degame-admin-test-test-%").in("event_key",requiredEvents);
    if(testError)return json({error:"Could not verify required email certification tests; live mode remains blocked."},503);
    const passed=new Set((tests??[]).map(row=>row.event_key));
    const missing=requiredEvents.filter(event=>!passed.has(event));
    if(missing.length)return json({error:"Live email activation is blocked. Complete test-mode delivery and webhook reconciliation for: "+missing.join(", ")+"."},409);
    const {data:liveTests,error:liveTestError}=await admin.from("email_delivery_attempts").select("id").eq("provider_key",p.providerKey).eq("status","delivered").like("idempotency_key","degame-admin-test-live-%").limit(1);
    if(liveTestError)return json({error:"Live credential validation could not be checked; live mode remains blocked."},503);
    if(!liveTests?.length)return json({error:"Live email activation is blocked until a one-message live-credential test is delivered to an explicitly entered test recipient."},409);
  }
  if (p.action === "configure") {
    const secretKind = p.live ? "live" : "test";
    const suppliedCredential = p.live ? p.liveCredential : p.testCredential;
    const suppliedWebhook = p.live ? p.liveWebhookSecret : p.testWebhookSecret;
    if (suppliedCredential) {
      const saved = await vaultRequest({ action: "save", capability: p.capability, providerKey: p.providerKey, secretKind, secret: suppliedCredential });
      if (!saved.ok) return json({ error: "Credential could not be saved to DeGame Central Vault." }, saved.status);
    }
    if (suppliedWebhook) {
      const saved = await vaultRequest({ action: "save", capability: `${p.capability}_webhook`, providerKey: p.providerKey, secretKind, secret: suppliedWebhook });
      if (!saved.ok) return json({ error: "Webhook secret could not be saved to DeGame Central Vault." }, saved.status);
    }
  }
  if(p.action==="configure"&&p.enabled){
    const secretKind = p.live ? "live" : "test";
    const [credentialResult, webhookResult] = await Promise.all([
      vaultRequest({ action: "resolve", capability: p.capability, providerKey: p.providerKey, secretKind }),
      vaultRequest({ action: "resolve", capability: `${p.capability}_webhook`, providerKey: p.providerKey, secretKind }),
    ]);
    if (!credentialResult.ok || !webhookResult.ok) return json({ error: "Central Vault credential lookup failed." }, 503);
    const credential = typeof credentialResult.data?.secret === "string" ? credentialResult.data.secret : undefined;
    const webhook = typeof webhookResult.data?.secret === "string" ? webhookResult.data.secret : undefined;
    if((["live_streaming","payments","domain_ssl","media_storage","media_scanner","media_transcoder"].includes(p.capability)||p.settings.webhook_required===true)&&!webhook)return json({error:"A webhook signing secret for the selected test/live mode is required before enabling this provider."},409);
    const healthPath=p.endpoints.health_check;
    if(typeof healthPath!=="string"||!healthPath.startsWith("/")||healthPath.startsWith("//"))return json({error:"Configure a relative health_check endpoint before enabling this provider."},409);
    if(p.settings.credential_required!==false&&!credential)return json({error:"A Vault credential for the selected test/live mode is required by this provider configuration."},409);
    try{
      const result=await probeProviderHealth({
        baseUrl:p.baseUrl,
        healthPath,
        credential,
        authHeader:typeof p.settings.credential_header==="string"?p.settings.credential_header:typeof p.settings.auth_header==="string"?p.settings.auth_header:"Authorization",
        authPrefix:typeof p.settings.credential_prefix==="string"?p.settings.credential_prefix:typeof p.settings.auth_prefix==="string"?p.settings.auth_prefix:"Bearer ",
        ...healthContract(p.settings),
      });
      if(!result.healthy&&p.capability==="email"&&p.providerKey==="resend"&&result.status===401&&result.diagnosticCode==="restricted_api_key"){
        healthNeedsSendProbe=true;
      }else if(!result.healthy){
        const diagnostic=result.diagnostic?healthDiagnostic(result.status)+" "+result.diagnostic:healthDiagnostic(result.status);
        await admin.from("service_provider_bindings").update({health_status:"unhealthy",health_checked_at:new Date().toISOString(),health_error:("http_"+result.status+": "+diagnostic).slice(0,240)}).eq("capability",p.capability).eq("provider_key",p.providerKey).is("removed_at",null);
        return json({error:"HTTP "+result.status+": "+diagnostic+" Provider mode was not changed.",diagnostic,httpStatus:result.status},502);
      }
    }catch{
      await admin.from("service_provider_bindings").update({health_status:"unhealthy",health_checked_at:new Date().toISOString(),health_error:"Provider health check did not respond."}).eq("capability",p.capability).eq("provider_key",p.providerKey).is("removed_at",null);
      return json({error:"Provider health check did not respond. Provider mode was not changed."},502);
    }
  }
  if(p.action==="configure"&&!p.enabled){
    const dependencies:Array<{label:string;count:number|null;error:unknown}>=[];
    if(p.capability==="live_streaming"){
      const streams=await admin.from("stream_configs").select("id",{count:"exact",head:true}).eq("provider",p.providerKey);
      dependencies.push({label:"configured live streams",count:streams.count,error:streams.error});
    }else if(p.capability==="identity"){
      const [identity,business]=await Promise.all([
        admin.from("identity_verifications").select("id",{count:"exact",head:true}).in("status",["pending","processing"]).or("identity_provider.eq."+p.providerKey+",liveness_provider.eq."+p.providerKey),
        admin.from("business_verifications").select("id",{count:"exact",head:true}).in("status",["pending","processing"]).eq("verification_provider",p.providerKey),
      ]);
      dependencies.push({label:"pending identity verifications",count:identity.count,error:identity.error},{label:"pending business verifications",count:business.count,error:business.error});
    }else if(p.capability==="bank_verification"){
      const bank=await admin.from("business_verifications").select("id",{count:"exact",head:true}).in("status",["pending","processing"]).filter("provider_result->>bank_provider","eq",p.providerKey);
      dependencies.push({label:"pending bank verifications",count:bank.count,error:bank.error});
    }else if(["ai_text","ai_moderation","ai_embeddings"].includes(p.capability)){
      const policies=await admin.from("platform_ai_policies").select("workflow_key",{count:"exact",head:true}).eq("enabled",true).contains("provider_allowlist",[p.providerKey]);
      dependencies.push({label:"enabled AI workflows",count:policies.count,error:policies.error});
    }else if(["media_storage","media_scanner","media_transcoder"].includes(p.capability)){
       const jobs=await admin.from("media_processing_jobs").select("id",{count:"exact",head:true}).in("status",["INITIALIZED","UPLOADING","UPLOADED","QUARANTINED","SCANNING","PROMOTING","TRANSCODING","RETRY_WAIT"]);
       dependencies.push({label:"active media processing jobs",count:jobs.count,error:jobs.error});
     }else if(["email","sms","push"].includes(p.capability)){
      const alternatives=await admin.from("service_provider_bindings").select("id",{count:"exact",head:true})
        .eq("capability",p.capability).eq("enabled",true).eq("health_status","healthy").is("removed_at",null).neq("provider_key",p.providerKey);
      dependencies.push({label:"healthy alternate delivery providers",count:alternatives.error?null:(alternatives.count??0)>0?0:1,error:alternatives.error});
    }
    if(dependencies.some(item=>item.error))return json({error:"Provider dependencies could not be verified; disabling this provider was blocked."},503);
    const active=dependencies.filter(item=>(item.count??0)>0);
    if(active.length)return json({error:"Provider cannot be disabled while dependent workflows exist: "+active.map(item=>item.label+" ("+item.count+")").join(", ")+". Route those workflows to another healthy provider first."},409);
  }

  if(p.action==="remove"){
    const dependencies:Array<{label:string;count:number|null;error:unknown}>=[];
    if(p.capability==="payments"){
      const checks=await Promise.all([
        admin.from("guest_payment_orders").select("id",{count:"exact",head:true}).eq("provider",p.providerKey),
        admin.from("live_payment_orders").select("id",{count:"exact",head:true}).eq("provider",p.providerKey),
        admin.from("event_contributions").select("id",{count:"exact",head:true}).eq("provider_key",p.providerKey),
        admin.from("payments").select("id",{count:"exact",head:true}).eq("provider",p.providerKey),
        admin.from("payment_refunds").select("id",{count:"exact",head:true}).eq("provider",p.providerKey),
      ]);
      ["guest payment orders","live payment orders","event contributions","payments","refunds"].forEach((label,index)=>dependencies.push({label,count:checks[index].count,error:checks[index].error}));
    }else if(p.capability==="identity"){
      const [identity,business]=await Promise.all([
        admin.from("identity_verifications").select("id",{count:"exact",head:true}).in("status",["pending","processing"]).or("identity_provider.eq."+p.providerKey+",liveness_provider.eq."+p.providerKey),
        admin.from("business_verifications").select("id",{count:"exact",head:true}).in("status",["pending","processing"]).eq("verification_provider",p.providerKey),
      ]);
      dependencies.push({label:"pending identity verifications",count:identity.count,error:identity.error},{label:"pending business verifications",count:business.count,error:business.error});
    }else if(p.capability==="bank_verification"){
      const bank=await admin.from("business_verifications").select("id",{count:"exact",head:true}).in("status",["pending","processing"]).filter("provider_result->>bank_provider","eq",p.providerKey);
      dependencies.push({label:"pending bank verifications",count:bank.count,error:bank.error});
    }else if(["media_storage","media_scanner","media_transcoder"].includes(p.capability)){
       const jobs=await admin.from("media_processing_jobs").select("id",{count:"exact",head:true}).in("status",["INITIALIZED","UPLOADING","UPLOADED","QUARANTINED","SCANNING","PROMOTING","TRANSCODING","RETRY_WAIT"]);
       dependencies.push({label:"active media processing jobs",count:jobs.count,error:jobs.error});
     }else if(p.capability==="live_streaming"){
      const streams=await admin.from("stream_configs").select("id",{count:"exact",head:true}).eq("provider",p.providerKey);
      dependencies.push({label:"configured live streams",count:streams.count,error:streams.error});
    }else if(["ai_text","ai_moderation","ai_embeddings"].includes(p.capability)){
      const policies=await admin.from("platform_ai_policies").select("workflow_key",{count:"exact",head:true}).eq("enabled",true).contains("provider_allowlist",[p.providerKey]);
      dependencies.push({label:"enabled AI workflows",count:policies.count,error:policies.error});
    }
    if(dependencies.some(item=>item.error))return json({error:"Provider dependencies could not be verified; removal was blocked."},503);
    const active=dependencies.filter(item=>(item.count??0)>0);
    if(active.length)return json({error:"Provider removal is blocked by active or historical dependencies: "+active.map(item=>item.label+" ("+item.count+")").join(", ")+". Disable new routing first and preserve the provider for existing callbacks, refunds, verification and active sessions."},409);
  }
  if(p.action==="remove"){
    const removedAt=new Date().toISOString();
    const {error:removeError}=await admin.from("service_provider_bindings").update({
      enabled:false,is_live:false,removed_at:removedAt,health_status:"unknown",
      health_checked_at:null,health_error:null,updated_at:removedAt,
    }).eq("capability",p.capability).eq("provider_key",p.providerKey).is("removed_at",null);
    if(removeError)return json({error:"Provider removal was rejected."},400);
    return json({success:true,result:{removed:true,removedAt}});
  }
  if (p.action !== "configure") return json({ error: "Unsupported provider control action." }, 400);
  // Provider credentials and webhook secrets exist only in DeGame Central Vault.
  // Persist operational metadata directly; never call the legacy credential-taking RPC.
  const configuredAt = new Date().toISOString();
  const metadata = {
    capability: p.capability,
    provider_key: p.providerKey,
    enabled: p.enabled,
    is_live: p.live,
    base_url: p.baseUrl,
    endpoints: p.endpoints,
    settings: sanitizeSettings(p.settings),
    priority: p.priority,
    updated_at: configuredAt,
    updated_by: user.id,
    removed_at: null,
    health_status: "unknown",
    health_checked_at: null,
    health_error: null,
  };
  const { data, error } = await admin.from("service_provider_bindings")
    .upsert(metadata, { onConflict: "capability,provider_key" })
    .select("id,capability,provider_key,enabled,is_live,base_url,endpoints,settings,priority,updated_at")
    .single();
  if (error || !data) return json({ error: "Provider metadata persistence was rejected." }, 400);

  const { error: auditError } = await admin.from("audit_logs").insert({
    user_id: user.id,
    action: "provider.configured",
    entity_type: "service_provider",
    entity_id: data.id,
    new_data: { capability: p.capability, provider: p.providerKey, enabled: p.enabled, live: p.live, priority: p.priority },
  });
  if (auditError) return json({ error: "Provider metadata was saved but its audit event could not be recorded." }, 500);

  if (p.action === "configure") {
    const healthStatus = p.enabled ? (healthNeedsSendProbe && !p.live ? "unknown" : "healthy") : "unknown";
    const { error: healthUpdateError } = await admin.from("service_provider_bindings").update({
      health_status: healthStatus,
      health_checked_at: p.enabled ? new Date().toISOString() : null,
      health_error: healthNeedsSendProbe && !p.live ? "Resend sending-only credential confirmed; run a controlled test send to establish delivery health." : null,
    }).eq("capability", p.capability).eq("provider_key", p.providerKey).is("removed_at", null);
    if (healthUpdateError) return json({ error: "Provider metadata was saved but health state could not be updated." }, 500);
  }
  return json({ success: true, result: data });
});