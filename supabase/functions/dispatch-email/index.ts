import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";
import { buildEmailDeliveryRequest, isEmailDeliveryAccepted, parseEmailDeliveryResponse } from "../_shared/email-delivery-adapter.ts";
import { allowsTestServiceProviders } from "../_shared/service-provider-mode.js";
import { resolveServiceProviderCandidates, type ServiceProviderRuntimeConfig } from "../_shared/service-provider-fabric.ts";
import { emailSuppressionHash } from "../_shared/email-suppression.ts";
import { renderEmailTemplate } from "../_shared/email-renderer.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};
const Message = z.object({
  to: z.string().trim().email().max(254),
  subject: z.string().trim().min(1).max(200).optional(),
  html: z.string().min(1).max(200_000).optional(),
  text: z.string().max(50_000).optional(),
  eventKey: z.string().regex(/^[a-z][a-z0-9_.-]{1,95}$/).optional(),
  variables: z.record(z.string(), z.unknown()).optional(),
  idempotencyKey: z.string().max(128).optional(),
});
type DispatchMessage = z.infer<typeof Message> & { fromName?: string; fromEmail?: string | null; replyTo?: string | null; templateId?: string; templateSlug?: string };
const Body = z.object({ messages: z.array(Message).min(1).max(2000) }).strict();
const json = (body: unknown, status=200) => new Response(JSON.stringify(body), { status, headers: cors });
const allowTestProviders = allowsTestServiceProviders({
  runtimeEnvironment: Deno.env.get("DEGAME_RUNTIME_ENVIRONMENT"),
  allowTestProviders: Deno.env.get("DEGAME_ALLOW_TEST_SERVICE_PROVIDERS"),
  runtimeUrl: Deno.env.get("SUPABASE_URL"),
  canonicalRuntimeUrl: Deno.env.get("DEGAME_CANONICAL_RUNTIME_URL"),
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  const url = Deno.env.get("SUPABASE_URL"), serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey || req.headers.get("Authorization") !== "Bearer " + serviceKey) return json({ error: "Forbidden." }, 403);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Email dispatch request is invalid." }, 400);
  if (parsed.data.messages.some(message => message.eventKey ? false : (!message.subject || !message.html))) return json({ error: "Each message must specify a registered eventKey or explicit subject and html." }, 400);

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: suppressionKey, error: suppressionKeyError } = await admin.rpc("get_email_suppression_hmac_key");
  if (suppressionKeyError || typeof suppressionKey !== "string" || suppressionKey.length < 32) {
    return json({ error: "Email suppression safeguards are unavailable.", code: "EMAIL_SUPPRESSION_UNAVAILABLE" }, 503);
  }
  const { data: configs, error: configError } = await admin.from("service_provider_bindings")
    .select("id,capability,provider_key,enabled,is_live,priority,health_status,base_url,endpoints,settings")
    .eq("capability", "email").eq("enabled", true).is("removed_at", null);
  const runtimeConfigs = (configs ?? []).map(config => ({ ...config, credential: "", webhook_secret: null })) as ServiceProviderRuntimeConfig[];
  const providers = !configError && Array.isArray(runtimeConfigs)
    ? resolveServiceProviderCandidates(runtimeConfigs, {
      capability: "email",
      mode: allowTestProviders ? "test" : "live",
      requireHealth: true,
    })
    : [];
  if (configError || !providers.length) return json({ error: "No enabled Vault-backed email provider is available.", code: "EMAIL_PROVIDER_UNAVAILABLE" }, 503);

  let renderedMessages: DispatchMessage[];
  try { renderedMessages = await Promise.all(parsed.data.messages.map(async message => {
    if (!message.eventKey) return message;
    try {
      const rendered = await renderEmailTemplate(admin, message.eventKey, message.variables ?? {});
      return { ...message, subject: rendered.subject, html: rendered.html, text: rendered.text,
        fromName: rendered.senderDisplayName, fromEmail: rendered.senderEmail, replyTo: rendered.replyTo,
        templateId: rendered.templateId, templateSlug: rendered.templateSlug };
    } catch (error) { throw new Error(error instanceof Error ? error.message : "email_template_render_failed"); }
  })); } catch { return json({ error: "The selected DeGame email template is unavailable or not published.", code: "EMAIL_TEMPLATE_UNAVAILABLE" }, 409); }
  const attemptIds: string[] = [];
  const recipientHashes: string[] = [];
  for (const message of renderedMessages) {
    const recipientHash = await emailSuppressionHash(message.to, suppressionKey);
    const digest = async (value: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))), byte => byte.toString(16).padStart(2, "0")).join("");
    const { data: attempt, error: attemptError } = await admin.from("email_delivery_attempts").insert({
      event_key: message.eventKey ?? null, template_id: message.templateId ?? null, template_slug: message.templateSlug ?? null,
      provider_binding_id: providers[0].id, provider_key: providers[0].provider_key, recipient_hash: recipientHash,
      idempotency_key: message.idempotencyKey ?? null, status: "queued", rendered_subject: message.subject ?? null,
      html_sha256: await digest(message.html ?? ""), text_sha256: await digest(message.text ?? ""),
    }).select("id").single();
    if (attemptError || !attempt?.id) return json({ error: "Email delivery attempt could not be recorded.", code: "EMAIL_ATTEMPT_LEDGER_UNAVAILABLE" }, 503);
    attemptIds.push(attempt.id);
    recipientHashes.push(recipientHash);
  }
  const results: Array<{ index:number; success:boolean; provider?:string; providerMessageId?:string|null; trackingRecorded?:boolean; error?:string }> = new Array(parsed.data.messages.length);
  let cursor = 0;
  const worker = async () => {
    while (true) {
      const index = cursor++;
      if (index >= parsed.data.messages.length) return;
      const message = renderedMessages[index];
      const recipientHash = recipientHashes[index];
      const { data: suppression, error: suppressionError } = await admin.from("email_delivery_suppressions")
        .select("email_hash").eq("email_hash", recipientHash).maybeSingle();
      if (suppressionError) {
        await admin.from("email_delivery_attempts").update({status:"failed",error_code:"suppression_check_unavailable",updated_at:new Date().toISOString()}).eq("id",attemptIds[index]);
        results[index] = { index, success: false, error: "suppression_check_unavailable" };
        continue;
      }
      if (suppression) {
        await admin.from("email_delivery_attempts").update({status:"suppressed",error_code:"recipient_suppressed",updated_at:new Date().toISOString()}).eq("id",attemptIds[index]);
        results[index] = { index, success: false, error: "recipient_suppressed" };
        continue;
      }
      let delivered = false, uncertain = false, lastError = "provider_unavailable";
      for (const config of providers) {
        await admin.from("email_delivery_attempts").update({provider_binding_id:config.id,provider_key:config.provider_key,updated_at:new Date().toISOString()}).eq("id",attemptIds[index]);
        const apiBase = Deno.env.get("DEGAME_API_URL") ?? req.headers.get("x-degame-api-base") ?? Deno.env.get("DEGAME_CANONICAL_RUNTIME_URL");
        const vaultServiceToken = Deno.env.get("DEGAME_VAULT_SERVICE_TOKEN");
        const delegatedAdminAuthorization = req.headers.get("x-degame-admin-authorization");
        if (!apiBase || (!vaultServiceToken && !delegatedAdminAuthorization) || typeof config.base_url !== "string") continue;
        const vaultResponse = await fetch(new URL("/api/admin/providers/vault", apiBase), {
          method: "POST",
          headers: {
            "content-type": "application/json",
            ...(delegatedAdminAuthorization ? { authorization: delegatedAdminAuthorization } : { "x-degame-vault-service-token": vaultServiceToken! }),
          },
          body: JSON.stringify({ action: "resolve", capability: "email", providerKey: config.provider_key, secretKind: allowTestProviders ? "test" : "live" }),
        });
        const vaultResult = vaultResponse.ok ? await vaultResponse.json().catch(() => null) as { secret?: string } | null : null;
        if (!vaultResult?.secret) continue;
        config.credential = vaultResult.secret;
        const endpoint = config.endpoints?.send_email;
        if (typeof endpoint !== "string" || !endpoint.startsWith("/") || endpoint.startsWith("//")) continue;
        let sendUrl:URL;
        try {
          const base = new URL(config.base_url);
          const host = base.hostname.toLowerCase();
          const publicHttps = base.protocol === "https:" && host.includes(".")
            && host !== "localhost" && !host.endsWith(".localhost") && !host.endsWith(".local") && !host.endsWith(".internal")
            && !host.startsWith("[") && !/^(127|10|0|224|240)\./.test(host) && !/^192\.168\./.test(host)
            && !/^169\.254\./.test(host) && !/^172\.(1[6-9]|2[0-9]|3[01])\./.test(host);
          const localTestHttp = !config.is_live && allowTestProviders && base.protocol === "http:"
            && /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(host);
          if (base.username || base.password || (!publicHttps && !localTestHttp)) continue;
          sendUrl = new URL(endpoint,base);
          if (sendUrl.origin !== base.origin) continue;
        } catch { continue; }
        const configuredFromName = config.settings?.from_name;
        const fromName = typeof message.fromName === "string" && message.fromName.trim() ? message.fromName.trim() : (typeof configuredFromName === "string" && configuredFromName.trim() ? configuredFromName.trim() : "degame");
        const fromEmail = typeof message.fromEmail === "string" && message.fromEmail.trim() ? message.fromEmail : (typeof config.settings?.from_email === "string" ? config.settings.from_email : "");
        const replyTo = typeof message.replyTo === "string" && message.replyTo.trim() ? message.replyTo : (typeof config.settings?.reply_to === "string" ? config.settings.reply_to : null);
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fromEmail)) continue;
        const providerSettings = config.settings && typeof config.settings === "object" && !Array.isArray(config.settings)
          ? config.settings as Record<string, unknown>
          : {};
        const deliveryRequest = buildEmailDeliveryRequest(
          String(config.provider_key ?? ""),
          providerSettings,
          String(config.credential),
          fromName,
          fromEmail,
          replyTo,
          { to: message.to, subject: message.subject!, html: message.html!, text: message.text, idempotencyKey: message.idempotencyKey },
        );
        if (!deliveryRequest) continue;
        let providerAccepted = false, providerUncertain = false, providerMessageId:string|null = null;
        for (let attempt=0;attempt<3&&!providerAccepted&&!providerUncertain;attempt++) {
          try {
            const headers:Record<string,string> = { ...deliveryRequest.headers };
            if(message.idempotencyKey)headers["Idempotency-Key"]=message.idempotencyKey;
            const response=await fetch(sendUrl,{
              method:"POST",headers,body:deliveryRequest.body,
              redirect:"manual",signal:AbortSignal.timeout(15000),
            });
            const raw=await response.text();
            let result:Record<string,unknown>|null=null;
            try{result=raw?JSON.parse(raw) as Record<string,unknown>:null;}catch{result=null;}
            if(isEmailDeliveryAccepted(deliveryRequest.adapter,result,providerSettings,response.status)){
              providerAccepted=true;
              const normalized=parseEmailDeliveryResponse(deliveryRequest.adapter,result,providerSettings);
              providerMessageId=normalized.providerMessageId;
              await admin.from("service_provider_bindings").update({health_status:"healthy",health_checked_at:new Date().toISOString(),health_error:null})
                .eq("capability","email").eq("provider_key",config.provider_key);
              break;
            }
            if([400,422].includes(response.status)){
              lastError="provider_rejected_message";
              break;
            }
            if([401,403,404,429].includes(response.status)){
              lastError=response.status===429?"provider_rate_limited":"provider_configuration_rejected";
              await admin.from("service_provider_bindings").update({health_status:"unhealthy",health_checked_at:new Date().toISOString(),health_error:lastError})
                .eq("capability","email").eq("provider_key",config.provider_key);
              break;
            }
            if(response.status>=500||response.status===0){
              lastError="provider_unavailable_after_submission";
              providerUncertain=true;
              await admin.from("service_provider_bindings").update({health_status:"unhealthy",health_checked_at:new Date().toISOString(),health_error:lastError})
                .eq("capability","email").eq("provider_key",config.provider_key);
              break;
            }
            lastError="provider_rejected_message";
            break;
          } catch {
            lastError="provider_outcome_unknown";
            providerUncertain=true;
            await admin.from("service_provider_bindings").update({health_status:"unhealthy",health_checked_at:new Date().toISOString(),health_error:lastError})
              .eq("capability","email").eq("provider_key",config.provider_key);
          }
          if(!providerAccepted&&!providerUncertain&&attempt<2)await new Promise(resolve=>setTimeout(resolve,300*(2**attempt)));
        }
        if(providerAccepted){
          delivered=true;
          let trackingRecorded=false;
          let finalStatus="accepted";
          if(providerMessageId){
            const sentAt=new Date().toISOString();
            const {error:insertError}=await admin.from("email_delivery_messages").insert({
              provider_binding_id:config.id,provider_key:config.provider_key,provider_message_id:providerMessageId,
              recipient_hash:recipientHash,idempotency_key:message.idempotencyKey??null,status:"accepted",
              last_event_type:"email.sent",last_event_at:sentAt,sent_at:sentAt,updated_at:sentAt,
            });
            if(!insertError)trackingRecorded=true;
            else if(String((insertError as {code?:string}).code??"")==="23505"){
              const {data:existing,error:lookupError}=await admin.from("email_delivery_messages").select("id,status").eq("provider_key",config.provider_key).eq("provider_message_id",providerMessageId).maybeSingle();
              if(!lookupError&&existing){
                finalStatus=typeof existing.status==="string"?existing.status:"accepted";
                const {error:updateError}=await admin.from("email_delivery_messages").update({provider_binding_id:config.id,recipient_hash:recipientHash,idempotency_key:message.idempotencyKey??null,updated_at:sentAt}).eq("id",existing.id);
                trackingRecorded=!updateError;
              }
            }
          }
          await admin.from("email_delivery_attempts").update({status:finalStatus,provider_binding_id:config.id,provider_key:config.provider_key,provider_message_id:providerMessageId,updated_at:new Date().toISOString(),error_code:null}).eq("id",attemptIds[index]);
          results[index]={index,success:true,provider:config.provider_key,providerMessageId,trackingRecorded};
          break;
        }
        if(providerUncertain){
          uncertain=true;
          break;
        }
        // Only definitive provider rejection permits trying the next provider.
      }
      if(!delivered){await admin.from("email_delivery_attempts").update({status:uncertain?"queued":"failed",error_code:uncertain?"provider_outcome_unknown":lastError,updated_at:new Date().toISOString()}).eq("id",attemptIds[index]);results[index]={index,success:false,error:uncertain?"provider_outcome_unknown":lastError};}
    }
  };
  await Promise.all(Array.from({length:Math.min(8,parsed.data.messages.length)},()=>worker()));
  const sent=results.filter(result=>result.success).length;
  const failed=results.length-sent;
  return json({success:sent===results.length,sent,failed,providersAttempted:providers.length,results},sent===results.length?200:207);
});
