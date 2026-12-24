import { createClient } from "npm:@supabase/supabase-js@2";
import { sendPush } from "../_shared/providers/push.ts";
import { resolveServiceProviderCandidates, type ServiceProviderRuntimeConfig } from "../_shared/service-provider-fabric.ts";
import { allowsTestPaymentProviders } from "../_shared/payment-provider-mode.js";

const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-internal-worker-token","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(status:number,body:Record<string,unknown>)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json","Cache-Control":"no-store"}});
const secureEqual=(a:string,b:string)=>{if(a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0;};
const isProvider=(v:unknown):v is ServiceProviderRuntimeConfig=>{
 if(!v||typeof v!=="object"||Array.isArray(v))return false;
 const x=v as Record<string,unknown>;
 return x.capability==="push"&&x.enabled===true&&x.health_status==="healthy"&&typeof x.provider_key==="string"&&
  typeof x.base_url==="string"&&typeof x.credential==="string"&&typeof x.priority==="number"&&
  typeof x.is_live==="boolean"&&!!x.endpoints&&typeof x.endpoints==="object"&&!!x.settings&&typeof x.settings==="object";
};
const allowTestProviders = allowsTestPaymentProviders({
 runtimeEnvironment: Deno.env.get("DEGAME_RUNTIME_ENVIRONMENT"),
 allowTestProviders: Deno.env.get("DEGAME_ALLOW_TEST_PAYMENT_PROVIDERS"),
 runtimeUrl: Deno.env.get("SUPABASE_URL"),
 canonicalRuntimeUrl: Deno.env.get("DEGAME_CANONICAL_RUNTIME_URL"),
});
const retryAt=(attempts:number)=>new Date(Date.now()+Math.min(360,Math.pow(2,Math.min(attempts,8)))*60_000).toISOString();
const errorCode=(error:unknown)=>error&&typeof error==="object"&&"code" in error&&typeof (error as {code:unknown}).code==="string"
 ?(error as {code:string}).code.slice(0,100):"push_provider_unavailable";

Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return json(405,{error:"Method not allowed."});
 const url=Deno.env.get("SUPABASE_URL"),service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!url||!service)return json(503,{error:"Push worker is unavailable."});
 const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
 const serviceAuthorized=req.headers.get("Authorization")==="Bearer "+service;
 const supplied=req.headers.get("x-internal-worker-token")||"";
 const {data:internalSecret}=await admin.rpc("get_event_notification_worker_secret");
 const internalAuthorized=typeof internalSecret==="string"&&supplied.length>=32&&secureEqual(supplied,internalSecret);
 if(!serviceAuthorized&&!internalAuthorized)return json(403,{error:"Forbidden."});

 const body=await req.json().catch(()=>({}));
 const limit=Number.isInteger(body?.limit)?Math.max(1,Math.min(200,body.limit)):50;
 const {data:items,error:claimError}=await admin.rpc("claim_push_delivery_outbox",{p_limit:limit});
 if(claimError)return json(503,{error:"Push delivery queue could not be claimed."});
 if(!items?.length)return json(200,{success:true,claimed:0,sent:0,failed:0,skipped:0});

 const {data:providerRows,error:providerError}=await admin.rpc("get_service_provider_routing_config" as never,{p_capability:"push"} as never) as unknown as {data:ServiceProviderRuntimeConfig[]|null;error:unknown};
 const routedProviders=!providerError&&Array.isArray(providerRows)?resolveServiceProviderCandidates(providerRows,{capability:"push",mode:allowTestProviders?"test":"live",requireHealth:true}):[];
 const providers=routedProviders.filter(isProvider);
 let sent=0,failed=0,skipped=0;
 for(const item of items){
  const parent=await admin.from("event_notification_outbox").select("status").eq("id",item.event_notification_id).maybeSingle();
  if(parent.data?.status==="cancelled"){
   await admin.from("push_delivery_outbox").update({status:"cancelled",last_error:"parent_notification_cancelled",updated_at:new Date().toISOString()}).eq("id",item.id);
   skipped++;continue;
  }
  const {data:devices,error:deviceError}=await admin.from("user_push_devices")
   .select("id,platform,token").eq("user_id",item.recipient_user_id).eq("enabled",true).is("revoked_at",null);
  if(deviceError){
   const attempts=Number(item.attempts)||1;
   await admin.from("push_delivery_outbox").update({status:attempts>=8?"dead_letter":"retry_wait",available_at:retryAt(attempts),last_error:"push_device_lookup_failed",updated_at:new Date().toISOString()}).eq("id",item.id);
   failed++;continue;
  }
  if(!devices?.length){
   await admin.from("push_delivery_outbox").update({status:"cancelled",last_error:"no_active_push_devices",updated_at:new Date().toISOString()}).eq("id",item.id);
   skipped++;continue;
  }
  if(providerError||!providers.length){
   const attempts=Number(item.attempts)||1;
   await admin.from("push_delivery_outbox").update({status:attempts>=8?"dead_letter":"retry_wait",available_at:retryAt(attempts),last_error:"push_provider_not_configured",updated_at:new Date().toISOString()}).eq("id",item.id);
   failed++;continue;
  }

  let itemFailed=false;
  const payload=item.payload&&typeof item.payload==="object"?item.payload:{};
  for(const device of devices){
   const idempotencyKey=`${item.idempotency_key}:${device.id}`;
   const {data:existing}=await admin.from("push_delivery_attempts").select("id,status,attempts").eq("outbox_id",item.id).eq("device_id",device.id).maybeSingle();
   if(existing?.status==="sent")continue;
   const attemptCount=(Number(existing?.attempts)||0)+1;
   const {data:attempt,error:attemptError}=await admin.from("push_delivery_attempts").upsert({
    outbox_id:item.id,device_id:device.id,idempotency_key:idempotencyKey,status:"processing",
    attempts:attemptCount,updated_at:new Date().toISOString()
   },{onConflict:"outbox_id,device_id"}).select("id").single();
   if(attemptError||!attempt){
    itemFailed=true;continue;
   }
   let delivered=false,lastFailure="push_provider_unavailable";
   for(const provider of providers){
    try{
     if(typeof provider.settings.idempotency_header!=="string"||!provider.settings.idempotency_header.trim())
      throw Object.assign(new Error("idempotency_header_required"),{code:"PROVIDER_NOT_CONFIGURED"});
     const result=await sendPush(provider,{
      token:device.token,platform:device.platform,title:String(payload.title),body:String(payload.body),
      data:payload.data&&typeof payload.data==="object"?payload.data:{},
      deep_link:typeof payload.deep_link==="string"?payload.deep_link:undefined,
      notification_id:item.id
     },idempotencyKey);
     const accepted=Array.isArray(provider.settings.success_statuses)
      ?provider.settings.success_statuses.filter((v:unknown):v is string=>typeof v==="string").map((v:string)=>v.toLowerCase())
      :["accepted","queued","sent","success","ok"];
     if(!accepted.includes(result.status.toLowerCase()))throw Object.assign(new Error("provider_rejected_push"),{code:"PROVIDER_REJECTED"});
     await admin.from("push_delivery_attempts").update({
      status:"sent",provider_key:result.providerKey,provider_message_id:result.messageId,
      sent_at:new Date().toISOString(),last_error:null,updated_at:new Date().toISOString()
     }).eq("id",attempt.id);
     delivered=true;break;
    }catch(error){lastFailure=errorCode(error);}
   }
   if(!delivered){
    await admin.from("push_delivery_attempts").update({
     status:"retry_wait",last_error:lastFailure,updated_at:new Date().toISOString()
    }).eq("id",attempt.id);
    itemFailed=true;
   }
  }

  if(itemFailed){
   const attempts=Number(item.attempts)||1;
   await admin.from("push_delivery_outbox").update({
    status:attempts>=8?"dead_letter":"retry_wait",available_at:retryAt(attempts),
    last_error:"one_or_more_push_devices_failed",updated_at:new Date().toISOString()
   }).eq("id",item.id);
   failed++;
  }else{
   await admin.from("push_delivery_outbox").update({
    status:"sent",sent_at:new Date().toISOString(),last_error:null,updated_at:new Date().toISOString()
   }).eq("id",item.id);
   sent++;
  }
 }
 return json(200,{success:failed===0,claimed:items.length,sent,failed,skipped});
});
