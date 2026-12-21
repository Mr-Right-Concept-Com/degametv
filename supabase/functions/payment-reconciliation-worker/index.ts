import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { z } from "npm:zod@3";
import { createServiceClient } from "../_shared/supabase.ts";
import { loadPaymentProviderRegistry, paymentProviderAdapters } from "../_shared/payments/registry.ts";

const bodySchema=z.object({batchSize:z.number().int().min(1).max(20).default(10)}).strict();
const jobSchema=z.object({
 id:z.string().uuid(),lease_token:z.string().uuid(),
 provider_key:z.string().min(1).max(120),payment_reference:z.string().min(1).max(160),
 payment_mode:z.enum(["test","live"]),expected_amount_minor:z.number().int().positive(),
 expected_currency:z.string().regex(/^[A-Z]{3}$/),attempts:z.number().int().positive(),
}).passthrough();
const json=(status:number,body:Record<string,unknown>)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
const safeEqual=(a:string,b:string)=>{if(a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0;};
const hex=(bytes:ArrayBuffer)=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,"0")).join("");
const sha256=async(value:string)=>hex(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value)));
const randomToken=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,"0")).join("");
type Db=ReturnType<typeof createServiceClient>;

async function sendGuestScreeningTicketEmail(db:Db,url:string,service:string,reference:string):Promise<boolean>{
 const {data:order,error}=await db.from("guest_payment_orders").select("id,ticket_id,email,currency,email_sent_at").eq("provider_reference",reference).maybeSingle();
 if(error)throw error;
 if(!order)throw new Error("guest_payment_order_not_found");
 if(order.email_sent_at)return true;
 const {data:siteSetting,error:settingError}=await db.from("platform_settings").select("setting_value,is_public").eq("setting_key","public_site_url").maybeSingle();
 if(settingError)throw settingError;
 let canonical:string|null=null;
 try{const site=new URL(typeof siteSetting?.setting_value==="string"?siteSetting.setting_value:"");if(siteSetting?.is_public===true&&site.protocol==="https:")canonical=site.origin;}catch{canonical=null;}
 if(!canonical)throw new Error("canonical_public_site_url_unavailable");
 const {data:claim,error:claimError}=await db.from("guest_payment_orders").update({email_sent_at:new Date().toISOString()}).eq("id",order.id).is("email_sent_at",null).select("id").maybeSingle();
 if(claimError)throw claimError;
 if(!claim)throw new Error("guest_ticket_email_delivery_already_claimed");
 const {data:ticket,error:ticketError}=await db.from("screening_tickets").select("ticket_code,watch_code,expires_at,screening_id,location,price,payment_status,refunded_at").eq("id",order.ticket_id).maybeSingle();
 if(ticketError)throw ticketError;
 const {data:screening,error:screeningError}=ticket?await db.from("screenings").select("title").eq("id",ticket.screening_id).maybeSingle():{data:null,error:null};
 if(screeningError)throw screeningError;
 if(!ticket||ticket.payment_status!=="completed"||ticket.refunded_at){await db.from("guest_payment_orders").update({email_sent_at:null}).eq("id",order.id);throw new Error("fulfilled_screening_ticket_integrity_failure");}
 const response=await fetch(url+"/functions/v1/send-watch-email",{method:"POST",headers:{Authorization:"Bearer "+service,apikey:service,"Content-Type":"application/json"},body:JSON.stringify({email:order.email,movieTitle:screening?.title||"Your DeGame screening",watchUrl:canonical+"/watch/"+ticket.watch_code+"?email="+encodeURIComponent(order.email),ticketCode:ticket.ticket_code,expiresAt:ticket.expires_at,location:ticket.location,price:Number(ticket.price),currency:order.currency}),signal:AbortSignal.timeout(20000)}).catch(()=>null);
 if(!response?.ok){await db.from("guest_payment_orders").update({email_sent_at:null}).eq("id",order.id);throw new Error("guest_ticket_email_delivery_failed");}
 return true;
}

async function fulfillVerifiedOrder(db:Db,url:string,service:string,reference:string,transactionId:string,amountMinor:number,currency:string):Promise<Record<string,unknown>>{
 if(reference.startsWith("DTVW_")){
  const {data,error}=await db.rpc("credit_personal_wallet_topup",{p_reference:reference,p_transaction_id:transactionId,p_amount_minor:amountMinor,p_currency:currency});
  if(error)throw error;
  return {kind:"wallet_topup",result:data};
 }
 if(reference.startsWith("DTVG_")){
  const {data,error}=await db.rpc("complete_event_contribution",{p_reference:reference,p_transaction_id:transactionId,p_amount_minor:amountMinor,p_currency:currency});
  if(error)throw error;
  return {kind:"event_contribution",result:data};
 }
 if(reference.startsWith("DTVL_")){
  const {data:order,error:orderError}=await db.from("live_payment_orders").select("status,user_id,email,metadata,email_sent_at").eq("provider_reference",reference).maybeSingle();
  if(orderError)throw orderError;
  if(!order)throw new Error("live_payment_order_not_found");
  let claimToken:string|null=null,claimOwned=false;
  if(order.user_id===null&&order.email_sent_at&&order.status==="paid"){
   const {data:existing,error:existingError}=await db.from("tickets").select("id").eq("metadata->>payment_reference",reference).limit(2);
   if(existingError)throw existingError;
   if(!existing||existing.length!==1)throw new Error("paid_live_order_ticket_integrity_failure");
   return {kind:"live_order",result:{already_paid:true,ticket_id:existing[0].id},emailSent:true};
  }
  if(order.user_id===null){
   const {data:claimed,error}=await db.rpc("claim_live_payment_email",{p_reference:reference});
   if(error)throw error;
   if(claimed!==true)throw new Error("live_guest_claim_delivery_already_leased");
   claimOwned=true;claimToken=randomToken();
  }
  const claimHash=claimToken?await sha256(claimToken):null;
  const {data:completed,error}=await db.rpc("complete_live_payment_order",{
   p_reference:reference,p_transaction_id:transactionId,p_amount_minor:amountMinor,p_currency:currency,p_claim_token_hash:claimHash,
  });
  if(error){
   if(claimOwned)await db.from("live_payment_orders").update({email_delivery_claimed_at:null}).eq("provider_reference",reference);
   throw error;
  }
  const record=completed&&typeof completed==="object"&&!Array.isArray(completed)?completed as Record<string,unknown>:{};
  if(order.user_id===null&&claimOwned&&claimToken){
   const {data:siteSetting,error:settingError}=await db.from("platform_settings").select("setting_value,is_public").eq("setting_key","public_site_url").maybeSingle();
   if(settingError)throw settingError;
   let deliveryUrl:string|null=null;
   try{const site=new URL(typeof siteSetting?.setting_value==="string"?siteSetting.setting_value:"");if(siteSetting?.is_public===true&&site.protocol==="https:")deliveryUrl=new URL("/live/claim?token="+encodeURIComponent(claimToken),site).toString();}catch{deliveryUrl=null;}
   const mail=deliveryUrl?await fetch(url+"/functions/v1/send-watch-email",{method:"POST",headers:{Authorization:"Bearer "+service,apikey:service,"Content-Type":"application/json"},body:JSON.stringify({email:record.email??order.email,movieTitle:record.title||"Live event",watchUrl:deliveryUrl,ticketCode:record.ticket_code,expiresAt:record.valid_until,location:(order.metadata&&typeof order.metadata==="object"&&!Array.isArray(order.metadata)&&typeof (order.metadata as Record<string,unknown>).country_code==="string"?(order.metadata as Record<string,unknown>).country_code:"Global"),price:Number(record.price),currency:record.currency}),signal:AbortSignal.timeout(20000)}).catch(()=>null):null;
   if(!mail?.ok){await db.from("live_payment_orders").update({email_delivery_claimed_at:null}).eq("provider_reference",reference);throw new Error("live_guest_claim_email_delivery_failed");}
   const {error:updateError}=await db.from("live_payment_orders").update({email_sent_at:new Date().toISOString(),email_delivery_claimed_at:null}).eq("provider_reference",reference);
   if(updateError)throw updateError;
  }
  const {data:fulfilledTickets,error:ticketError}=await db.from("tickets").select("id").eq("metadata->>payment_reference",reference).limit(2);
  if(ticketError)throw ticketError;
  if(!fulfilledTickets||fulfilledTickets.length!==1)throw new Error("live_order_ticket_integrity_failure");
  return {kind:"live_order",result:completed};
 }
 const {data:completed,error}=await db.rpc("complete_guest_payment_order",{p_reference:reference,p_transaction_id:transactionId,p_amount_minor:amountMinor,p_currency:currency});
 if(error)throw error;
 const emailSent=await sendGuestScreeningTicketEmail(db,url,service,reference);
 return {kind:"guest_screening_order",result:completed,emailSent};
}

serve(async(req:Request)=>{
 if(req.method!=="POST")return json(405,{error:"Method not allowed."});
 const url=Deno.env.get("SUPABASE_URL"),service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!url||!service)return json(503,{error:"Reconciliation worker is not configured."});
 const authorization=req.headers.get("Authorization")??"";
 if(!safeEqual(authorization,`Bearer ${service}`))return json(401,{error:"Service authorization required."});
 const parsed=bodySchema.safeParse(await req.json().catch(()=>({})));
 if(!parsed.success)return json(400,{error:"Invalid reconciliation batch request."});
 const db=createServiceClient(url,service);
 try{
  const {data:claimed,error:claimError}=await db.rpc("claim_payment_reconciliation_jobs",{p_limit:parsed.data.batchSize,p_lease_seconds:90});
  if(claimError||!Array.isArray(claimed))return json(503,{error:"Reconciliation jobs could not be claimed safely."});
  if(claimed.length===0)return json(200,{processed:0,results:[]});
  const providers=await loadPaymentProviderRegistry(db,{
   runtimeEnvironment:Deno.env.get("DEGAME_RUNTIME_ENVIRONMENT")??null,
   allowTestProviders:Deno.env.get("DEGAME_ALLOW_TEST_PAYMENT_PROVIDERS")??null,
   runtimeUrl:url,
   canonicalRuntimeUrl:Deno.env.get("DEGAME_CANONICAL_RUNTIME_URL")??null,
  });
  const results:Record<string,unknown>[]=[];
  for(const raw of claimed){
   const parsedJob=jobSchema.safeParse(raw);
   if(!parsedJob.success){results.push({outcome:"invalid_claimed_job"});continue;}
   const job=parsedJob.data,id=job.id,lease=job.lease_token,reference=job.payment_reference;
   try{
    const provider=providers.find(p=>p.provider_key===job.provider_key&&p.is_live===(job.payment_mode==="live"));
    const adapter=paymentProviderAdapters.get(job.provider_key);
    if(!provider||!adapter)throw new Error("provider_runtime_unavailable");
    const verified=await adapter.verifyTransaction(reference,provider);
    const matches=verified.status==="paid"&&Number.isSafeInteger(verified.amountMinor)&&verified.amountMinor===job.expected_amount_minor&&verified.currency.toUpperCase()===job.expected_currency;
    const terminal=verified.status==="failed"||verified.status==="refunded";
    if(verified.status==="paid"&&!matches){
     const {data,error}=await db.rpc("complete_payment_reconciliation_job",{p_job_id:id,p_lease_token:lease,p_outcome:"mismatch",p_provider_status:verified.status,p_provider_transaction_id:verified.rawId});
     if(error||data!==true)throw new Error("reconciliation_lease_lost");
     results.push({jobId:id,outcome:"mismatch",providerStatus:verified.status});continue;
    }
    if(terminal){
     const {data,error}=await db.rpc("complete_payment_reconciliation_job",{p_job_id:id,p_lease_token:lease,p_outcome:"mismatch",p_provider_status:verified.status,p_provider_transaction_id:verified.rawId});
     if(error||data!==true)throw new Error("reconciliation_lease_lost");
     results.push({jobId:id,outcome:"mismatch",providerStatus:verified.status});continue;
    }
    if(!matches){
     const delay=Math.min(3600,30*Math.pow(2,Math.min(job.attempts-1,7)));
     const {data,error}=await db.rpc("fail_payment_reconciliation_job",{p_job_id:id,p_lease_token:lease,p_error_code:"provider_status_pending",p_retry_after_seconds:delay});
     if(error)throw error;
     results.push({jobId:id,outcome:data??"failed",providerStatus:verified.status});continue;
    }
    const fulfillment=await fulfillVerifiedOrder(db,url,service,reference,verified.rawId||reference,verified.amountMinor,verified.currency.toUpperCase());
    const {data,error}=await db.rpc("complete_payment_reconciliation_job",{
     p_job_id:id,p_lease_token:lease,p_outcome:"completed",p_provider_status:verified.status,p_provider_transaction_id:verified.rawId,
    });
    if(error||data!==true)throw new Error("reconciliation_lease_lost_after_idempotent_fulfillment");
    results.push({jobId:id,outcome:"completed",providerStatus:verified.status,fulfillment});
   }catch(error){
    const delay=Math.min(3600,30*Math.pow(2,Math.min(job.attempts-1,7)));
    const code=error instanceof Error?error.message:"reconciliation_provider_error";
    const {data,error:failError}=await db.rpc("fail_payment_reconciliation_job",{p_job_id:id,p_lease_token:lease,p_error_code:code,p_retry_after_seconds:delay});
    results.push({jobId:id,outcome:failError?"lease_lost":data??"failed"});
   }
  }
  return json(200,{processed:results.length,results});
 }catch(error){
  console.error("payment-reconciliation-worker",error);
  return json(503,{error:"Reconciliation batch could not be completed."});
 }
});
