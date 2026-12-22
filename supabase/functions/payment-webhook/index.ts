import { allowsTestPaymentProviders } from "../_shared/payment-provider-mode.js";
import { loadPaymentProviderRegistry } from "../_shared/payments/registry.ts";
import { createServiceClient, type TypedSupabaseClient } from "../_shared/supabase.ts";
import { isJsonObject } from "../_shared/json.ts";
import type { Json } from "../_shared/database.types.ts";
import { buildPaymentVerificationRequest, expectedPaymentSuccessEvent, extractPaymentWebhookReference, normalizePaymentWebhookEvent, parsePaymentVerificationResponse, verifyPaymentWebhookSignature } from "../_shared/payment-verification-adapter.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
const allowTestPaymentProviders = allowsTestPaymentProviders({
  runtimeEnvironment: Deno.env.get("DEGAME_RUNTIME_ENVIRONMENT") ?? null,
  allowTestProviders: Deno.env.get("DEGAME_ALLOW_TEST_PAYMENT_PROVIDERS") ?? null,
  runtimeUrl: Deno.env.get("SUPABASE_URL") ?? null,
  canonicalRuntimeUrl: Deno.env.get("DEGAME_CANONICAL_RUNTIME_URL") ?? null,
});

const json=(status:number,body:Record<string,unknown>)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
const isRecord=(value:unknown):value is Record<string,unknown> =>
 value!==null&&typeof value==="object"&&!Array.isArray(value);
type PaymentOrderLookup={provider:string|null;provider_mode:string|null;provider_checkout_id:string|null;amount_minor:number;currency:string;status?:string;email_sent_at?:string|null;user_id?:string|null;metadata?:Json|null};

const hex=(bytes:ArrayBuffer)=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,"0")).join("");
const randomToken=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,"0")).join("");
const sha256=async(value:string)=>hex(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value)));
async function claimWebhookEvent(admin:TypedSupabaseClient,providerKey:string,eventType:string,reference:string,providerEventId:string|null,raw:string){
 const payloadHash=await sha256(raw);
 // Prefer the gateway's immutable event envelope ID. Gateways without one use a
 // payload digest so exact retries remain idempotent without guessing from transaction IDs.
 const eventKey=providerEventId ? "provider:"+providerEventId : "body:"+payloadHash;
 const {data,error}=await admin.rpc("claim_payment_webhook_event",{
  p_provider_key:providerKey,p_event_key:eventKey,p_event_type:eventType,
  p_payment_reference:reference,p_payload_sha256:payloadHash
 });
 if(error)throw error;
 return {payloadHash,eventKey,claimed:isJsonObject(data)&&data.claimed===true,duplicate:isJsonObject(data)&&data.duplicate===true,status:isJsonObject(data)&&typeof data.status==="string"?data.status:"unknown"};
}
async function completeWebhookEvent(admin:TypedSupabaseClient,providerKey:string,eventKey:string,payloadHash:string){
 const {data,error}=await admin.rpc("complete_payment_webhook_event",{p_provider_key:providerKey,p_event_key:eventKey,p_payload_sha256:payloadHash});
 if(error||data!==true)throw error??new Error("webhook_event_completion_failed");
}
async function enqueuePaymentReconciliation(
 admin:TypedSupabaseClient,
 order:PaymentOrderLookup,
 reference:string,
 reason:string,
):Promise<boolean>{
 if(!order.provider||!order.provider_mode||!Number.isSafeInteger(order.amount_minor)||order.amount_minor<=0||!order.currency){
  throw new Error("payment_order_reconciliation_contract_incomplete");
 }
 const {data,error}=await admin.rpc("enqueue_payment_reconciliation_job",{
  p_provider_key:order.provider,
  p_payment_reference:reference,
  p_payment_mode:order.provider_mode==="live"?"live":"test",
  p_expected_amount_minor:order.amount_minor,
  p_expected_currency:order.currency,
  p_reason:reason,
 });
 if(error)throw error;
 return typeof data==="string"&&data.length>0;
}
async function failWebhookEvent(admin:TypedSupabaseClient,providerKey:string,eventKey:string,payloadHash:string,code:string){
 await admin.rpc("fail_payment_webhook_event",{p_provider_key:providerKey,p_event_key:eventKey,p_payload_sha256:payloadHash,p_error_code:code});
}
async function sendTicketEmail(admin:TypedSupabaseClient,url:string,service:string,reference:string){
 const {data:order}=await admin.from("guest_payment_orders").select("id,ticket_id,email,currency,email_sent_at").eq("provider_reference",reference).maybeSingle();
 if(!order||order.email_sent_at)return false;
 const {data:siteSetting}=await admin.from("platform_settings").select("setting_value,is_public").eq("setting_key","public_site_url").maybeSingle();
 const origin=typeof siteSetting?.setting_value==="string"?siteSetting.setting_value:"";
 let canonical:string|null=null;
 try{const site=new URL(origin);if(siteSetting?.is_public===true&&site.protocol==="https:")canonical=site.origin;}catch{canonical=null;}
 if(!canonical)return false;
 const {data:claim}=await admin.from("guest_payment_orders").update({email_sent_at:new Date().toISOString()}).eq("id",order.id).is("email_sent_at",null).select("id").maybeSingle();
 if(!claim)return false;
 const {data:ticket}=await admin.from("screening_tickets").select("ticket_code,watch_code,expires_at,screening_id,location,price").eq("id",order.ticket_id).maybeSingle();
 const {data:screening}=ticket?await admin.from("screenings").select("title").eq("id",ticket.screening_id).maybeSingle():{data:null};
 if(!ticket){await admin.from("guest_payment_orders").update({email_sent_at:null}).eq("id",order.id);return false;}
 const response=await fetch(url+"/functions/v1/send-watch-email",{method:"POST",headers:{Authorization:"Bearer "+service,apikey:service,"Content-Type":"application/json"},body:JSON.stringify({email:order.email,movieTitle:screening?.title||"Your DeGameTV screening",watchUrl:canonical+"/watch/"+ticket.watch_code+"?email="+encodeURIComponent(order.email),ticketCode:ticket.ticket_code,expiresAt:ticket.expires_at,location:ticket.location,price:Number(ticket.price),currency:order.currency}),signal:AbortSignal.timeout(20000)}).catch(()=>null);
 if(!response?.ok)await admin.from("guest_payment_orders").update({email_sent_at:null}).eq("id",order.id);
 return Boolean(response?.ok);
}
serve(async(req:Request)=>{
 if(req.method!=="POST")return json(405,{error:"Method not allowed."});
 const url=Deno.env.get("SUPABASE_URL") ?? null,service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!url||!service)return json(503,{error:"Webhook processor unavailable."});
 const raw=await req.text();
 try{
  const admin=createServiceClient(url,service);
  const parsedEvent:unknown=JSON.parse(raw);
  const reference=extractPaymentWebhookReference(parsedEvent);
  if(typeof reference!=="string"||(!/^DTV_[A-Za-z0-9]+$/.test(reference)&&!/^DTVL_[A-Za-z0-9]+$/.test(reference)&&!/^DTVG_[A-Za-z0-9]+$/.test(reference)&&!/^DTVW_[A-Za-z0-9]+$/.test(reference)))return json(400,{error:"Invalid payment reference."});
  const liveOrder=reference.startsWith("DTVL_");
  const contributionOrder=reference.startsWith("DTVG_");
  const walletTopupOrder=reference.startsWith("DTVW_");
  let orderLookup:PaymentOrderLookup|null=null;
  if(liveOrder){
   const {data,error}=await admin.from("live_payment_orders").select("provider,provider_mode,provider_checkout_id,amount_minor,currency,metadata,email_sent_at,status,user_id").eq("provider_reference",reference).maybeSingle();
   if(error||!data)return json(404,{error:"Payment order not found."});
   orderLookup={provider:data.provider,provider_mode:data.provider_mode,provider_checkout_id:data.provider_checkout_id,amount_minor:data.amount_minor,currency:data.currency,metadata:data.metadata,email_sent_at:data.email_sent_at,status:data.status,user_id:data.user_id};
  }else if(contributionOrder){
   const {data,error}=await admin.from("event_contributions").select("provider:provider_key,provider_mode,provider_checkout_id,amount_minor,currency,status").eq("provider_reference",reference).maybeSingle();
   if(error||!data)return json(404,{error:"Payment order not found."});
   orderLookup={provider:data.provider,provider_mode:data.provider_mode,provider_checkout_id:data.provider_checkout_id,amount_minor:data.amount_minor,currency:data.currency,status:data.status};
  }else if(walletTopupOrder){
   const {data,error}=await admin.from("wallet_topup_orders").select("provider:provider_key,provider_mode,provider_checkout_id,amount_minor,currency,status").eq("provider_reference",reference).maybeSingle();
   if(error||!data)return json(404,{error:"Payment order not found."});
   orderLookup={provider:data.provider,provider_mode:data.provider_mode,provider_checkout_id:data.provider_checkout_id,amount_minor:data.amount_minor,currency:data.currency,status:data.status};
  }else{
   const {data,error}=await admin.from("guest_payment_orders").select("provider,provider_mode,provider_checkout_id,amount_minor,currency").eq("provider_reference",reference).maybeSingle();
   if(error||!data)return json(404,{error:"Payment order not found."});
   orderLookup={provider:data.provider,provider_mode:data.provider_mode,provider_checkout_id:data.provider_checkout_id,amount_minor:data.amount_minor,currency:data.currency};
  }
  if(!orderLookup?.provider)return json(404,{error:"Payment order not found."});
  const mode=orderLookup.provider_mode==="live"?"live":"test";
  if(mode==="test"&&!allowTestPaymentProviders)return json(403,{error:"Test-mode payment webhooks are restricted to isolated test environments."});
  const runtimeProviders=await loadPaymentProviderRegistry(admin,{
   runtimeEnvironment:Deno.env.get("DEGAME_RUNTIME_ENVIRONMENT") ?? null,
   allowTestProviders:Deno.env.get("DEGAME_ALLOW_TEST_PAYMENT_PROVIDERS") ?? null,
   runtimeUrl:url,
   canonicalRuntimeUrl:Deno.env.get("DEGAME_CANONICAL_RUNTIME_URL") ?? null,
  }).catch(()=>[]);
  const provider=runtimeProviders.find(candidate=>candidate.provider_key===orderLookup?.provider&&candidate.is_live===(mode==="live"));
  const credential=provider?.credential;
  const webhookSecret=provider?.webhook_secret;
  if(!provider?.enabled||provider.health_status!=="healthy"||!provider.base_url||!credential||!webhookSecret)return json(503,{error:"The payment provider is disabled or has no healthy Vault-backed runtime configuration."});
  const baseUrl=provider.base_url;
  const settings=provider.settings;
  const endpoints=provider.endpoints;
  let signatureValid=false;
  try {
   signatureValid=await verifyPaymentWebhookSignature(settings,String(orderLookup.provider??""),webhookSecret,req.headers,raw);
  } catch {
   return json(503,{error:"Payment webhook adapter is unavailable."});
  }
  if(!signatureValid)return json(401,{error:"Invalid webhook signature."});
  if(liveOrder&&orderLookup.status==="paid"&&orderLookup.email_sent_at)return json(200,{received:true,verified:true,alreadyPaid:true,emailSent:true});

  const normalizedEvent=normalizePaymentWebhookEvent(settings,String(orderLookup.provider??""),parsedEvent);
  if(normalizedEvent.reference!==reference)return json(400,{error:"Webhook reference does not match the selected payment adapter."});
  const eventName=normalizedEvent.eventName;
  const providerEventId=normalizedEvent.providerEventId;
  let successEvent:string;
  try {
   successEvent=expectedPaymentSuccessEvent(settings,String(orderLookup.provider??""));
  } catch {
   return json(503,{error:"Payment webhook adapter is unavailable."});
  }
  if(eventName!==(typeof settings.success_event==="string"?settings.success_event:successEvent))return json(200,{received:true,ignored:true});
  let webhookClaim:{payloadHash:string;eventKey:string;claimed:boolean;duplicate:boolean;status:string};
  try{webhookClaim=await claimWebhookEvent(admin,String(orderLookup.provider),eventName,reference,providerEventId,raw);}
  catch(error){console.error("payment-webhook event claim",error);return json(503,{error:"Webhook event could not be claimed safely."});}
  if(!webhookClaim.claimed)return json(200,{received:true,verified:true,duplicate:true,processing:webhookClaim.status==="processing",alreadyProcessed:webhookClaim.status==="processed"});
  const verifyPath=endpoints.payment_verify;
  if(typeof verifyPath!=="string"||!verifyPath.startsWith("/")||verifyPath.startsWith("//"))return json(503,{error:"Payment verification endpoint is not configured."});
  let verificationRequest:ReturnType<typeof buildPaymentVerificationRequest>;
  try {
   verificationRequest=buildPaymentVerificationRequest({
    providerKey:String(orderLookup.provider??""),
    settings,
    baseUrl,
    endpoint:verifyPath,
    credential,
    reference,
    checkoutId:orderLookup.provider_checkout_id,
   });
  } catch {
   return json(503,{error:"Invalid payment verification adapter configuration."});
  }
  const verification=await fetch(verificationRequest.url,{
   method:verificationRequest.method,
   headers:verificationRequest.headers,
   ...(verificationRequest.body?{body:verificationRequest.body}:{}),
   signal:AbortSignal.timeout(15000),
  }).catch(()=>null);
  if(!verification)return json(503,{error:"Payment verification provider is unavailable."});
  const providerResult=await verification.json().catch(()=>null);
  const normalized=parsePaymentVerificationResponse(verificationRequest.adapter,verification.ok,providerResult,reference);
  const result:Record<string,unknown>={
   verified:normalized.verified,
   status:normalized.verified?"paid":"unpaid",
   transaction_id:normalized.transactionId,
   amount_minor:normalized.amountMinor,
   currency:normalized.currency,
  };
  const verifiedAmount=Number(result?.amount_minor);
  const verifiedCurrency=typeof result?.currency==="string"?result.currency.toUpperCase():"";
  const amountOrCurrencyMismatch=verifiedAmount!==Number(orderLookup.amount_minor)||verifiedCurrency!==String(orderLookup.currency).toUpperCase();
  if(!verification.ok||result?.verified!==true||result?.status!=="paid"||!Number.isSafeInteger(verifiedAmount)||!verifiedCurrency||amountOrCurrencyMismatch){
   let reconciliationQueued=false;
   try{reconciliationQueued=await enqueuePaymentReconciliation(admin,orderLookup,reference,amountOrCurrencyMismatch?"webhook_amount_or_currency_mismatch":"webhook_verification_pending");}
   catch(error){console.error("payment-webhook reconciliation enqueue",error);}
   await failWebhookEvent(admin,String(orderLookup.provider),webhookClaim.eventKey,webhookClaim.payloadHash,amountOrCurrencyMismatch?"provider_amount_or_currency_mismatch":"provider_verification_pending");
   return json(202,{received:true,verified:false,reconciliationQueued,retryScheduled:reconciliationQueued,mismatch:amountOrCurrencyMismatch});
  }
  if(walletTopupOrder){
   const {data:credited,error:creditError}=await admin.rpc("credit_personal_wallet_topup",{
    p_reference:reference,p_transaction_id:String(result.transaction_id||reference),
    p_amount_minor:Number(result.amount_minor),p_currency:String(result.currency).toUpperCase()
   });
   if(creditError){await failWebhookEvent(admin,String(orderLookup.provider),webhookClaim.eventKey,webhookClaim.payloadHash,"wallet_credit_failed");return json(409,{error:"Payment was verified but Personal Wallet credit could not be completed."});}
   await completeWebhookEvent(admin,String(orderLookup.provider),webhookClaim.eventKey,webhookClaim.payloadHash);
   return json(200,{received:true,verified:true,walletCredit:credited,entitlementGranted:false});
  }
  if(contributionOrder){
   const {data:completed,error:completeError}=await admin.rpc("complete_event_contribution",{
    p_reference:reference,p_transaction_id:String(result.transaction_id||reference),
    p_amount_minor:Number(result.amount_minor),p_currency:String(result.currency)
   });
   if(completeError){await failWebhookEvent(admin,String(orderLookup.provider),webhookClaim.eventKey,webhookClaim.payloadHash,"contribution_settlement_failed");return json(409,{error:"Payment was verified but the contribution ledger could not be completed."});}
   await completeWebhookEvent(admin,String(orderLookup.provider),webhookClaim.eventKey,webhookClaim.payloadHash);
   return json(200,{received:true,verified:true,fulfillment:completed,entitlementGranted:false});
  }
  const liveOrderRow=liveOrder?orderLookup:null;
  let claimToken:string|null=null,emailClaimed=false;
  if(liveOrder&&liveOrderRow?.user_id===null){
   const {data:claim}=await admin.rpc("claim_live_payment_email",{p_reference:reference});
   if(claim!==true)return json(202,{received:true,verified:true,fulfillment:"email_delivery_in_progress"});
   emailClaimed=true;claimToken=randomToken();
  }
  const claimHash=claimToken?await sha256(claimToken):null;
  const args=liveOrder?{p_reference:reference,p_transaction_id:String(result.transaction_id||reference),p_amount_minor:Number(result.amount_minor),p_currency:String(result.currency),p_claim_token_hash:claimHash}:{p_reference:reference,p_transaction_id:String(result.transaction_id||reference),p_amount_minor:Number(result.amount_minor),p_currency:String(result.currency)};
  const {data:completed,error:completeError}=await admin.rpc(liveOrder?"complete_live_payment_order":"complete_guest_payment_order",args);
  if(completeError){
   if(emailClaimed)await admin.from("live_payment_orders").update({email_delivery_claimed_at:null}).eq("provider_reference",reference);
   return json(409,{error:"Payment verification did not match the pending order."});
  }
  let emailSent=false;
  const completedRecord=isJsonObject(completed)?completed:null;
  if(liveOrder&&typeof completedRecord?.ticket_id==="string"&&typeof completedRecord.email==="string"&&emailClaimed&&claimToken){
   const {data:siteSetting}=await admin.from("platform_settings").select("setting_value,is_public").eq("setting_key","public_site_url").maybeSingle();
   const origin=typeof siteSetting?.setting_value==="string"?siteSetting.setting_value:"";
   let deliveryUrl:string|null=null;
   try{const siteUrl=new URL(origin);if(siteSetting?.is_public===true&&siteUrl.protocol==="https:")deliveryUrl=new URL("/live/claim?token="+encodeURIComponent(claimToken),siteUrl).toString();}catch{deliveryUrl=null;}
   const mail=deliveryUrl?await fetch(url+"/functions/v1/send-watch-email",{method:"POST",headers:{Authorization:"Bearer "+service,apikey:service,"Content-Type":"application/json"},body:JSON.stringify({email:completedRecord.email,movieTitle:completedRecord.title||"Live event",watchUrl:deliveryUrl,ticketCode:completedRecord.ticket_code,expiresAt:completedRecord.valid_until,location:(isJsonObject(liveOrderRow?.metadata)&&typeof liveOrderRow.metadata.country_code==="string"?liveOrderRow.metadata.country_code:"Global"),price:Number(completedRecord.price),currency:completedRecord.currency}),signal:AbortSignal.timeout(20000)}).catch(()=>null):null;
   emailSent=Boolean(mail?.ok);
   await admin.from("live_payment_orders").update(emailSent?{email_sent_at:new Date().toISOString(),email_delivery_claimed_at:null}:{email_delivery_claimed_at:null}).eq("provider_reference",reference);
  }else if(!liveOrder)emailSent=await sendTicketEmail(admin,url,service,reference);
  await completeWebhookEvent(admin,String(orderLookup.provider),webhookClaim.eventKey,webhookClaim.payloadHash);
  return json(200,{received:true,verified:true,fulfillment:completed,emailSent});
 }catch(error){console.error("payment-webhook",error);return json(500,{error:"Webhook could not be processed."});}
});
