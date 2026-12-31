import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";
import { buildEmailDeliveryRequest, isEmailDeliveryAccepted, parseEmailDeliveryResponse } from "../_shared/email-delivery-adapter.ts";
import { renderEmailTemplate, renderEmailTemplateById } from "../_shared/email-renderer.ts";
import { emailSuppressionHash } from "../_shared/email-suppression.ts";
import { isSafeProviderBaseUrl } from "../_shared/provider-health-adapter.ts";
import { resolveCentralVaultSecret } from "../_shared/central-vault.ts";
const Body=z.discriminatedUnion("action",[z.object({action:z.literal("test_send"),to:z.string().email().max(254),eventKey:z.string().regex(/^[a-z][a-z0-9_.-]{1,95}$/),credentialMode:z.enum(["test","live"]).optional(),templateId:z.string().uuid().optional()}).strict(),z.object({action:z.literal("reconcile")}).strict()]);
type EmailServiceProviderBinding = {
 id: string;
 provider_key: string;
 base_url: string | null;
 endpoints: Record<string, unknown> | null;
 settings: Record<string, unknown> | null;
 is_live: boolean;
 priority: number;
};
function isRecord(value: unknown): value is Record<string, unknown> {
 return value !== null && typeof value === "object" && !Array.isArray(value);
}
function isEmailServiceProviderBinding(value: unknown): value is EmailServiceProviderBinding {
 if (!isRecord(value)) return false;
 return typeof value.id === "string"
  && typeof value.provider_key === "string"
  && (value.base_url === null || typeof value.base_url === "string")
  && (value.endpoints == null || isRecord(value.endpoints))
  && (value.settings == null || isRecord(value.settings))
  && typeof value.is_live === "boolean"
  && typeof value.priority === "number";
}
const corsHeaders={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization,apikey,content-type,x-client-info","Access-Control-Allow-Methods":"POST,OPTIONS","Content-Type":"application/json","Cache-Control":"no-store"};
const json=(status:number,body:Record<string,unknown>)=>new Response(JSON.stringify(body),{status,headers:corsHeaders});
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:corsHeaders});
 if(req.method!=="POST")return json(405,{error:"Method not allowed."});
 const url=Deno.env.get("SUPABASE_URL")??"",anon=Deno.env.get("SUPABASE_ANON_KEY")??"",service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")??"";
 const authorization=req.headers.get("Authorization")??"";
 if(!url||!anon||!service||!authorization.startsWith("Bearer "))return json(503,{error:"Admin email service unavailable."});
 const caller=createClient(url,anon,{global:{headers:{Authorization:authorization}},auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error:authError}=await caller.auth.getUser();
 if(authError||!user)return json(401,{error:"Authentication required."});
 const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:role,error:roleError}=await admin.from("user_roles").select("user_id").eq("user_id",user.id).eq("role","super_admin").maybeSingle();
 if(roleError||!role)return json(403,{error:"Super administrator access required."});
 const parsed=Body.safeParse(await req.json().catch(()=>null));
 if(!parsed.success)return json(400,{error:"Invalid email management request."});
 if(parsed.data.action==="reconcile"){
  const {data:workerSecret,error:workerSecretError}=await admin.rpc("get_event_notification_worker_secret");
  if(workerSecretError||typeof workerSecret!=="string"||workerSecret.length<32)return json(503,{error:"Webhook reconciliation credential is unavailable."});
  const response=await fetch(new URL("/functions/v1/dispatch-provider-webhooks",url),{method:"POST",headers:{"x-internal-worker-token":workerSecret,"Content-Type":"application/json"},body:JSON.stringify({limit:100}),redirect:"manual",signal:AbortSignal.timeout(25000)}).catch(()=>null);
  if(!response)return json(503,{error:"Webhook reconciliation worker is unavailable."});
  const result=await response.json().catch(()=>null);
  if(!response.ok||!result)return json(502,{error:"Webhook reconciliation failed."});
  return json(200,{success:result.success===true,claimed:result.claimed??0,processed:result.processed??0,failed:result.failed??0});
 }
 let templateId=parsed.data.templateId;
 if(!templateId){
  const {data:assignment,error:aError}=await admin.from("email_event_assignments").select("template_id,is_enabled").eq("event_key",parsed.data.eventKey).maybeSingle();
  if(aError||!assignment?.is_enabled)return json(409,{error:"Email event is not enabled."});
  templateId=assignment.template_id;
 }
 if(!templateId)return json(409,{error:"No published email template is assigned to this event."});
 const {data:template,error:tError}=await admin.from("email_templates").select("variables_schema,status").eq("id",templateId).in("status",parsed.data.templateId?["draft","published"]:["published"]).maybeSingle();
 if(tError||!template)return json(409,{error:"Selected DeGame email template is unavailable."});
 const schema=template.variables_schema&&typeof template.variables_schema==="object"?template.variables_schema as Record<string,unknown>:{};
 const variables=Object.fromEntries(Object.entries(schema).map(([key,value])=>[key,value&&typeof value==="object"&&"sample" in value?(value as {sample:unknown}).sample:"Preview"]));
 const eventKey=parsed.data.eventKey??"";
 if(!parsed.data.templateId&&!eventKey)return json(400,{error:"An event key is required when previewing by event."});
 let rendered:Awaited<ReturnType<typeof renderEmailTemplate>>;
 try{rendered=parsed.data.templateId?await renderEmailTemplateById(admin,templateId,variables,true):await renderEmailTemplate(admin,eventKey,variables);}catch{return json(409,{error:"The selected DeGame template could not be rendered."});}
 const {data:suppressionKey,error:suppressionKeyError}=await admin.rpc("get_email_suppression_hmac_key");
 if(suppressionKeyError||typeof suppressionKey!=="string"||suppressionKey.length<32)return json(503,{error:"Email suppression safeguards are unavailable."});
 const recipientHash=await emailSuppressionHash(parsed.data.to,suppressionKey);
 const {data:suppression,error:suppressionError}=await admin.from("email_delivery_suppressions").select("email_hash").eq("email_hash",recipientHash).maybeSingle();
 if(suppressionError)return json(503,{error:"Recipient suppression status could not be checked."});
 if(suppression)return json(409,{error:"This test recipient is on the email suppression list."});
 const credentialMode=parsed.data.credentialMode??"test";
 const {data:bindings,error:bindingError}=await admin.from("service_provider_bindings").select("id,provider_key,base_url,endpoints,settings,is_live,priority").eq("capability","email").eq("is_live",false).is("removed_at",null).order("priority",{ascending:true});
 if(bindingError)return json(503,{error:"Test email provider configuration could not be loaded."});
 let selected:{
  binding:EmailServiceProviderBinding;
  credential:string;
  baseUrl:string;
  request:NonNullable<ReturnType<typeof buildEmailDeliveryRequest>>;
 }|null=null;
 const providerBindings=((bindings??[]) as unknown[]).filter(isEmailServiceProviderBinding);
 let vaultUnavailable=false;
 for(const binding of providerBindings){
  let credential:string|null=null;
  try{
   credential=await resolveCentralVaultSecret({apiUrl:Deno.env.get("DEGAME_API_URL"),assertionKey:Deno.env.get("DEGAME_VAULT_RESOLVE_HMAC_KEY")??Deno.env.get("DEGAME_VAULT_SERVICE_TOKEN"),capability:"email",providerKey:binding.provider_key,secretKind:credentialMode});
  }catch{
   vaultUnavailable=true;
   continue;
  }
  const baseUrl=binding.base_url;
  if(typeof credential!=="string"||!credential.trim()||typeof baseUrl!=="string"||!isSafeProviderBaseUrl(baseUrl))continue;
  const settings=binding.settings??{};
  const fromEmail=typeof rendered.senderEmail==="string"&&rendered.senderEmail.trim()?rendered.senderEmail:String(settings.from_email??"");
  const fromName=typeof rendered.senderDisplayName==="string"&&rendered.senderDisplayName.trim()?rendered.senderDisplayName:String(settings.from_name??"degame");
  const replyTo=typeof rendered.replyTo==="string"&&rendered.replyTo.trim()?rendered.replyTo:typeof settings.reply_to==="string"?settings.reply_to:null;
  const request=buildEmailDeliveryRequest(binding.provider_key,settings,credential,fromName,fromEmail,replyTo,{to:parsed.data.to,subject:rendered.subject,html:rendered.html,text:rendered.text,idempotencyKey:"degame-admin-test"});
  if(!request)continue;
  selected={binding,credential,baseUrl,request};break;
 }
 if(!selected)return vaultUnavailable?json(503,{error:"DeGame Central Vault is unavailable or not configured."}):json(409,{error:"No "+credentialMode+" email credential is saved in Vault for a non-live provider binding with a valid sender configuration."});
 const {binding,baseUrl,request}=selected;
 const endpoint=binding.endpoints&&typeof binding.endpoints==="object"?(binding.endpoints as Record<string,unknown>).send_email:null;
 if(typeof endpoint!=="string"||!endpoint.startsWith("/")||endpoint.startsWith("//"))return json(409,{error:"The selected test provider has no valid send_email endpoint."});
 const base=new URL(baseUrl),sendUrl=new URL(endpoint,base);
 if(sendUrl.origin!==base.origin||sendUrl.protocol!=="https:")return json(409,{error:"The selected provider send endpoint is not a safe HTTPS URL."});
 const idempotencyKey="degame-admin-test-"+credentialMode+"-"+crypto.randomUUID();
 const digest=async(value:string)=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value))),byte=>byte.toString(16).padStart(2,"0")).join("");
 const {data:attempt,error:attemptError}=await admin.from("email_delivery_attempts").insert({
  event_key:parsed.data.eventKey,template_id:rendered.templateId,template_slug:rendered.templateSlug,
  provider_binding_id:binding.id,provider_key:binding.provider_key,recipient_hash:recipientHash,idempotency_key:idempotencyKey,
  status:"queued",rendered_subject:rendered.subject,html_sha256:await digest(rendered.html),text_sha256:await digest(rendered.text??""),
 }).select("id").single();
 if(attemptError||!attempt?.id)return json(503,{error:"Test email attempt could not be recorded."});
 const headers={...request.headers,...(request.adapter==="resend"?{"Idempotency-Key":idempotencyKey}:{})};
 const response=await fetch(sendUrl,{method:"POST",headers,body:request.body,redirect:"manual",signal:AbortSignal.timeout(20000)}).catch(()=>null);
 if(!response){
  await admin.from("email_delivery_attempts").update({status:"failed",error_code:"provider_outcome_unknown",updated_at:new Date().toISOString()}).eq("id",attempt.id);
  return json(502,{error:"Test provider outcome is unknown. Check the provider dashboard before retrying."});
 }
 const providerPayload=await response.json().catch(()=>null);
 const accepted=isEmailDeliveryAccepted(request.adapter,providerPayload,binding.settings??{},response.status);
 const normalized=parseEmailDeliveryResponse(request.adapter,providerPayload,binding.settings??{});
 const checkedAt=new Date().toISOString();
 if(!accepted){
  await admin.from("email_delivery_attempts").update({status:"failed",error_code:"provider_http_"+response.status,updated_at:checkedAt}).eq("id",attempt.id);
  await admin.from("service_provider_bindings").update({health_status:"unhealthy",health_checked_at:checkedAt,health_error:"test_send_http_"+response.status}).eq("id",binding.id);
  return json(502,{error:"Test provider rejected the rendered message (HTTP "+response.status+").",httpStatus:response.status});
 }
 await admin.from("email_delivery_attempts").update({status:"accepted",provider_message_id:normalized.providerMessageId,updated_at:checkedAt}).eq("id",attempt.id);
 if(normalized.providerMessageId){
  await admin.from("email_delivery_messages").insert({provider_binding_id:binding.id,provider_key:binding.provider_key,provider_message_id:normalized.providerMessageId,recipient_hash:recipientHash,idempotency_key:idempotencyKey,status:"accepted",last_event_type:"email.sent",last_event_at:checkedAt,sent_at:checkedAt,updated_at:checkedAt});
 }
 await admin.from("service_provider_bindings").update({health_status:"healthy",health_checked_at:checkedAt,health_error:null}).eq("id",binding.id);
 return json(200,{success:true,mode:credentialMode,provider:binding.provider_key,providerMessageId:normalized.providerMessageId,eventKey:parsed.data.eventKey});

});
