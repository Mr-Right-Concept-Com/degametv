import { allowsTestPaymentProviders, providerMatchesRuntimeMode } from "../_shared/payment-provider-mode.js";
import { createServiceClient, createUserClient, type TypedSupabaseClient } from "../_shared/supabase.ts";
import { isJsonObject } from "../_shared/json.ts";
import { buildPaymentCheckoutRequest, parsePaymentCheckoutResponse } from "../_shared/payment-checkout-adapter.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { z } from "npm:zod@3.25.76";

const allowTestPaymentProviders = allowsTestPaymentProviders({
  runtimeEnvironment: Deno.env.get("DEGAME_RUNTIME_ENVIRONMENT"),
  allowTestProviders: Deno.env.get("DEGAME_ALLOW_TEST_PAYMENT_PROVIDERS"),
  runtimeUrl: Deno.env.get("SUPABASE_URL"),
  canonicalRuntimeUrl: Deno.env.get("DEGAME_CANONICAL_RUNTIME_URL"),
});

const schema=z.object({
 screeningId:z.string().uuid(),
 ticketType:z.enum(["live","replay","combo"]),
 method:z.string().regex(/^[a-z][a-z0-9_-]{1,63}$/).optional(),
 currency:z.string().regex(/^[A-Za-z]{3}$/),
 countryCode:z.string().regex(/^[A-Za-z]{2}$/).optional(),
 email:z.string().trim().email().max(254).optional(),
 cohortId:z.string().min(8).max(128).optional(),
}).strict();
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type, cf-ipcountry","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(status:number,body:Record<string,unknown>)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json","Cache-Control":"no-store"}});
const markProviderHealth=async(db:TypedSupabaseClient,id:string,status:'healthy'|'unhealthy',error:string|null=null)=>{await db.from('service_provider_bindings').update({health_status:status,health_checked_at:new Date().toISOString(),health_error:error}).eq('id',id);};
type PaymentProvider={id:string;provider_key:string;is_live:boolean;credential:string;settings:Record<string,unknown>;endpoints:Record<string,unknown>;base_url:string};
type AuthUser={id:string;email?:string|null};
const isRecord=(value:unknown):value is Record<string,unknown>=>typeof value==="object"&&value!==null&&!Array.isArray(value);
const parsePaymentProvider=(value:unknown):PaymentProvider|null=>{
 if(!isRecord(value)||typeof value.id!=="string"||typeof value.provider_key!=="string"||typeof value.is_live!=="boolean"||!providerMatchesRuntimeMode(value.is_live,allowTestPaymentProviders)||typeof value.credential!=="string"||!value.credential||!isRecord(value.settings)||!isRecord(value.endpoints)||typeof value.base_url!=="string")return null;
 return {id:value.id,provider_key:value.provider_key,is_live:value.is_live,credential:value.credential,settings:value.settings,endpoints:value.endpoints,base_url:value.base_url};
};
async function featureEnabled(db:TypedSupabaseClient,key:string,subject:string):Promise<boolean>{
 const {data:flag,error}=await db.from("platform_feature_controls").select("enabled,rollout_percentage,release_state").eq("feature_key",key).maybeSingle();
 if(error||!flag)return false;
 if(!flag.enabled||["draft","paused","rolled_back"].includes(flag.release_state))return false;
 if(flag.release_state==="released")return flag.rollout_percentage===100;
 const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(subject+":"+key));
 return new DataView(digest).getUint32(0,false)%100<flag.rollout_percentage;
}
async function convertAmount(baseUrl:string,service:string,amount:number,from:string,to:string,country:string):Promise<number>{
 if(from===to)return amount;
 const response=await fetch(baseUrl+"/functions/v1/convert-currency",{method:"POST",headers:{Authorization:"Bearer "+service,apikey:service,"Content-Type":"application/json"},body:JSON.stringify({amount,fromCurrency:from,toCurrency:to,country}),signal:AbortSignal.timeout(12000)});
 const result=await response.json().catch(()=>null);
 if(!response.ok||!Number.isFinite(result?.converted))throw new Error("FX conversion is unavailable for the selected currency.");
 return Number(result.converted);
}
serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return json(405,{error:"Method not allowed."});
 const url=Deno.env.get("SUPABASE_URL"),service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),anon=Deno.env.get("SUPABASE_ANON_KEY");
 const authorization=req.headers.get("Authorization")||"";
 if(!url||!service||!anon)return json(503,{error:"Checkout is unavailable."});
 const parsed=schema.safeParse(await req.json().catch(()=>null));
 if(!parsed.success)return json(400,{error:"Invalid event checkout request."});
 let user:AuthUser|null=null;
 const bearerToken=authorization.match(/^Bearer\s+(.+)$/i)?.[1]?.trim()??"";
 // Supabase clients attach the public anon key as Authorization for guests.
 // It is not an authenticated identity and must not block guest checkout.
 if(bearerToken&&bearerToken!==anon){
  const userClient=createUserClient(url,anon,authorization);
  const {data,error:userError}=await userClient.auth.getUser();
  if(userError||!data.user)return json(401,{error:"Your sign-in session is invalid. Sign in again or use guest checkout."});
  user=data.user;
  if(parsed.data.method==="personal_wallet"){
   const {data:ownsWallet,error:ownerError}=await userClient.rpc("assert_personal_wallet_ticket_owner",{p_user_id:data.user.id});
   if(ownerError||ownsWallet!==true)return json(403,{error:"Your authenticated account does not own this Personal Wallet."});
  }
 }else if(!parsed.data.email)return json(400,{error:"Enter an email address for guest ticket delivery."});
 const db=createServiceClient(url,service);
 if(parsed.data.method==="personal_wallet"&&(!user||!user.email))return json(401,{error:"Sign in with a verified email address to use your Personal Wallet."});
 const cohortSubject=parsed.data.cohortId??user?.id??parsed.data.email?.toLowerCase()??"guest";
 if(!await featureEnabled(db,"cinema.ticketing",cohortSubject))return json(403,{error:"Ticket checkout is paused for this release cohort."});
 try{
  const {screeningId,ticketType}=parsed.data;
  const {data:profile}=user?await db.from("profiles").select("preferred_country,preferred_currency").eq("user_id",user.id).maybeSingle():{data:null};
  const edgeCountry=req.headers.get("cf-ipcountry")?.toUpperCase();
  const countryCode=parsed.data.countryCode?.toUpperCase()??profile?.preferred_country?.toUpperCase()??(edgeCountry&&/^[A-Z]{2}$/.test(edgeCountry)?edgeCountry:null);
  if(!countryCode)return json(422,{error:"Choose your country before starting checkout."});
  const {data:countryRule,error:countryError}=await db.from("country_currency_rules").select("country_code,currency_code").eq("country_code",countryCode).eq("enabled",true).maybeSingle();
  if(countryError||!countryRule)return json(422,{error:"Ticket checkout is not enabled for this country."});
  const currency=(parsed.data.currency??profile?.preferred_currency??countryRule.currency_code).toUpperCase();
  const {count:currencyCount}=await db.from("country_currency_rules").select("country_code",{count:"exact",head:true}).eq("currency_code",currency).eq("enabled",true);
  if(!currencyCount)return json(422,{error:"The selected transaction currency is not enabled."});

  const {data:screening,error}=await db.from("screenings").select("id,tenant_id,content_id,title,slug,status,lifecycle,live_price_ngn,live_price_usd,replay_price_ngn,replay_price_usd,base_price,base_currency,replay_base_price,replay_access_hours,replay_access_model,access_model,live_recording_status,live_replay_ready_at,screening_date,sales_open_at,sales_close_at,early_bird_price,early_bird_currency,early_bird_ends_at,early_bird_capacity,event_visibility,invite_only,presale_enabled").eq("id",screeningId).eq("status","published").maybeSingle();
  if(error||!screening)return json(404,{error:"Published event not found."});
  if(screening.lifecycle==="cancelled"||screening.lifecycle==="archived")return json(410,{error:"This event is no longer accepting purchases."});
  const now=Date.now();
  if(["live","combo"].includes(ticketType)){
   if(screening.sales_open_at&&now<Date.parse(screening.sales_open_at))return json(409,{error:"Ticket sales have not opened yet."});
   if(screening.sales_close_at&&now>=Date.parse(screening.sales_close_at))return json(409,{error:"Ticket sales have closed for this event."});
  }
  if(screening.invite_only===true||screening.event_visibility==="private"){
   if(!user)return json(403,{error:"This event requires an accepted invitation and a signed-in account."});
   const {data:invite,error:inviteError}=await db.from("event_access_invites").select("id").eq("screening_id",screening.id).eq("invited_user_id",user.id).eq("status","accepted").or("expires_at.is.null,expires_at.gt."+new Date().toISOString()).maybeSingle();
   if(inviteError||!invite)return json(403,{error:"An accepted invitation is required to purchase access to this private event."});
  }
  const {data:stream}=await db.from("live_streams").select("id,tenant_id,status,screening_id").eq("tenant_id",screening.tenant_id).eq("screening_id",screening.id).maybeSingle();
  if(!stream)return json(409,{error:"Live event has not been provisioned."});
   const {data:delivery,error:deliveryError}=await db.rpc("get_service_provider_runtime_config",{p_capability:"video_delivery"});
   const hasSecurePlayback=!deliveryError&&Array.isArray(delivery)&&delivery.some((candidate:unknown)=>
    isRecord(candidate)&&providerMatchesRuntimeMode(candidate.is_live,allowTestPaymentProviders)&&
    typeof candidate.credential==="string"&&candidate.credential.length>0&&typeof candidate.base_url==="string"&&
    isRecord(candidate.endpoints)&&typeof candidate.endpoints.playback_authorize==="string"&&
    candidate.endpoints.playback_authorize.startsWith("/")&&!candidate.endpoints.playback_authorize.startsWith("//")&&
    isRecord(candidate.settings)&&Array.isArray(candidate.settings.allowed_playback_origins)&&candidate.settings.allowed_playback_origins.length>0);
   if(!hasSecurePlayback)return json(503,{error:"Secure playback is not configured for this runtime. No charge was made."});
  if(["live","combo"].includes(ticketType)&&screening.presale_enabled===false&&stream.status==="scheduled"&&(!screening.screening_date||now<Date.parse(screening.screening_date)))return json(409,{error:"Advance ticket sales are disabled for this event."});
  if(["live","combo"].includes(ticketType)&&!["scheduled","live","starting"].includes(stream.status))return json(409,{error:"Live admission is not currently available."});
  if(ticketType==="live"&&screening.access_model==="FREE")return json(409,{error:"This event is free. Claim a free pass instead of checking out."});
  if(ticketType==="replay"&&screening.replay_access_model!=="SEPARATE_PRICE")return json(409,{error:"Replay access is included with the live ticket or available free; a separate replay purchase is not enabled."});
  if(ticketType==="replay"&&(!screening.live_replay_ready_at||screening.live_recording_status!=="ready"))return json(409,{error:"Replay is not ready yet."});

  const isNigeria=countryCode==="NG";
  const hasBasePrice=screening.base_price!==null&&screening.base_price!==undefined;
  const sourceCurrency=hasBasePrice?String(screening.base_currency||"").toUpperCase():(isNigeria?"NGN":"USD");
  const livePrice=Number(hasBasePrice?screening.base_price:(isNigeria?screening.live_price_ngn:screening.live_price_usd))||0;
  const replayPrice=Number(hasBasePrice?screening.replay_base_price:(isNigeria?screening.replay_price_ngn:screening.replay_price_usd))||0;
  let baseAmount=ticketType==="live"?livePrice:ticketType==="replay"?replayPrice:livePrice+(screening.replay_access_model==="SEPARATE_PRICE"?replayPrice:0);
  let pricingCurrency=sourceCurrency;
  if(!/^[A-Z]{3}$/.test(sourceCurrency)||!Number.isFinite(baseAmount)||baseAmount<=0)return json(409,{error:"This ticket price is not configured in a supported currency."});


  let usable: PaymentProvider[] = [];
  if(parsed.data.method!=="personal_wallet"){
   const {data:providers,error:providerError}=await db.rpc("get_service_provider_runtime_config",{p_capability:"payments"});
   if(providerError||!Array.isArray(providers)||!providers.length)return json(503,{error:"No payment provider is enabled in Admin Provider Vault."});
   usable=(Array.isArray(providers)?providers:[]).map((value:unknown)=>parsePaymentProvider(value)).filter((value):value is PaymentProvider=>value!==null).filter(value=>(
    providerMatchesRuntimeMode(value.is_live,allowTestPaymentProviders)&&value.credential.length>0&&Array.isArray(value.settings.supported_currencies)&&value.settings.supported_currencies.some((item:unknown)=>item===currency)
    &&typeof value.endpoints.checkout_initialize==="string"&&value.endpoints.checkout_initialize.startsWith("/")&&!value.endpoints.checkout_initialize.startsWith("//")&&typeof value.endpoints.payment_verify==="string"&&value.endpoints.payment_verify.startsWith("/")&&!value.endpoints.payment_verify.startsWith("//")&&typeof value.endpoints.refund==="string"&&value.endpoints.refund.startsWith("/")&&!value.endpoints.refund.startsWith("//")
    &&(!parsed.data.method||value.provider_key===parsed.data.method)
   ));
   if(!usable.length)return json(503,{error:"No live payment provider is enabled for this currency and payment method."});
  }
  const {data:authUser}=user?await db.auth.admin.getUserById(user.id):{data:null};
  const email=user?.email||authUser?.user?.email||parsed.data.email;
  if(!email)return json(400,{error:"An email address is required for ticket delivery."});

  let siteOrigin="";
  if(parsed.data.method!=="personal_wallet"){
   const {data:siteSetting,error:siteError}=await db.from("platform_settings").select("setting_value,is_public").eq("setting_key","public_site_url").maybeSingle();
   const siteUrl=typeof siteSetting?.setting_value==="string"?siteSetting.setting_value:"";
   try{const site=new URL(siteUrl);const isIsolatedLoopbackOrigin=allowTestPaymentProviders&&site.protocol==="http:"&&["localhost","127.0.0.1"].includes(site.hostname);if(siteError||siteSetting?.is_public!==true||(site.protocol!=="https:"&&!isIsolatedLoopbackOrigin)||site.username||site.password)throw new Error("invalid_site");siteOrigin=site.origin;}
   catch{return json(503,{error:"The canonical public return URL has not been published in God Mode."});}
  }

  const reference=(parsed.data.method==="personal_wallet"?"DTVLW_":"DTVL_")+crypto.randomUUID().replaceAll("-","");
  let earlyBirdReserved=false;
  if(["live","combo"].includes(ticketType)&&screening.early_bird_price!==null&&screening.early_bird_price!==undefined&&screening.early_bird_ends_at&&Date.now()<Date.parse(screening.early_bird_ends_at)&&Number(screening.early_bird_capacity)>0){
   const earlyBirdAmount=Number(screening.early_bird_price);
   const earlyBirdCurrency=String(screening.early_bird_currency||sourceCurrency).toUpperCase();
   if(!Number.isFinite(earlyBirdAmount)||earlyBirdAmount<=0||earlyBirdAmount>livePrice||!/^[A-Z]{3}$/.test(earlyBirdCurrency))return json(409,{error:"The event early-bird price configuration is invalid."});
   const {data:reserved,error:reserveError}=await db.rpc("reserve_event_early_bird_slot",{p_screening_id:screening.id,p_provider_reference:reference,p_expires_at:new Date(Date.now()+20*60*1000).toISOString()});
   if(reserveError)return json(503,{error:"Early-bird ticket capacity could not be reserved safely. Please retry."});
   earlyBirdReserved=reserved===true;
   if(earlyBirdReserved){baseAmount=earlyBirdAmount+(ticketType==="combo"&&screening.replay_access_model==="SEPARATE_PRICE"?replayPrice:0);pricingCurrency=earlyBirdCurrency;}
  }

  const convertedAmount=await convertAmount(url,service,baseAmount,pricingCurrency,currency,countryCode);
  const fractionDigits=new Intl.NumberFormat("en",{style:"currency",currency}).resolvedOptions().maximumFractionDigits??2;
  const minor=Math.round(convertedAmount*Math.pow(10,fractionDigits));
  const {data:commissionSetting,error:commissionError}=await db.from("platform_settings").select("setting_value").eq("setting_key","commission_rates").maybeSingle();
  const commissionConfig=isJsonObject(commissionSetting?.setting_value)?commissionSetting.setting_value:{};
  const creatorCommissionRate=Number(commissionConfig.creator);
  if(commissionError||!Number.isFinite(creatorCommissionRate)||creatorCommissionRate<0||creatorCommissionRate>0.5)return json(503,{error:"Creator commission policy is not configured safely."});
  const platformFeeMajor=Math.round(minor*creatorCommissionRate)/Math.pow(10,fractionDigits);
  if(!Number.isSafeInteger(minor)||minor<=0)return json(422,{error:"The converted ticket amount is invalid."});
  if(parsed.data.method==="personal_wallet"){
   if(!user||!email)return json(401,{error:"Sign in with a verified email address to use your Personal Wallet."});
   const {data:walletPurchase,error:walletError}=await db.rpc("purchase_personal_wallet_live_ticket",{
    p_user_id:user.id,p_screening_id:screening.id,p_stream_id:stream.id,p_ticket_type:ticketType,p_email:email,
    p_amount_minor:minor,p_amount_major:convertedAmount,p_platform_fee_major:platformFeeMajor,
    p_currency:currency,p_reference:reference,p_early_bird_reserved:earlyBirdReserved,
   });
   if(walletError||!isRecord(walletPurchase)||walletPurchase.success!==true){
    if(earlyBirdReserved)await db.rpc("release_event_early_bird_slot",{p_provider_reference:reference});
    const message=walletError?.message.includes("insufficient_personal_wallet_funds")
     ?"Your Personal Wallet balance is insufficient in "+currency+"."
     :"Personal Wallet checkout could not be completed. Your balance was not charged.";
    return json(409,{success:false,error:message});
   }
   return json(200,{success:true,walletPaid:true,reference,ticketId:walletPurchase.ticket_id,
    ticketCode:walletPurchase.ticket_code,screeningTitle:screening.title,email,amount:convertedAmount,currency,
    balanceMinor:walletPurchase.balance_minor});
  }
  const candidate=usable[0];
  const {data:createdOrder,error:insertError}=await db.from("live_payment_orders").insert({
   tenant_id:screening.tenant_id,user_id:user?.id??null,guest_checkout:!user,screening_id:screening.id,stream_id:stream.id,
   ticket_type:ticketType,provider:candidate.provider_key,provider_reference:reference,provider_mode:candidate.is_live?"live":"test",email,amount_minor:minor,amount_major:convertedAmount,platform_fee_major:platformFeeMajor,currency,
   metadata:{created_from:"viewer_checkout",guest_checkout:!user,provider_mode:candidate.is_live?"live":"test",country_code:countryCode,source_currency:pricingCurrency,base_amount:baseAmount,early_bird_reserved:earlyBirdReserved},
  }).select("id").single();
  if(insertError||!createdOrder?.id){if(earlyBirdReserved)await db.rpc("release_event_early_bird_slot",{p_provider_reference:reference});return json(503,{error:"Could not create a secure ticket order. No charge was made."});}
  let checkoutUrl:string|null=null,selected:PaymentProvider|null=null,selectedCheckoutId:string|null=null;
  for(const provider of usable){
   try{
    const checkoutEndpoint=provider.endpoints.checkout_initialize;if(typeof checkoutEndpoint!=="string")continue;const target=new URL(checkoutEndpoint,provider.base_url);
    if(target.origin!==new URL(provider.base_url).origin){await markProviderHealth(db,provider.id,"unhealthy","Checkout endpoint host mismatch.");continue;}
    const callbackUrl=new URL("/payment/return?reference="+reference,siteOrigin).toString();
    const metadata={screening_id:screening.id,stream_id:stream.id,ticket_type:ticketType,country_code:countryCode,reference};
    const checkoutRequest=buildPaymentCheckoutRequest({
     providerKey:provider.provider_key,
     credential:provider.credential,
     settings:provider.settings,
    },{
     email,
     amountMinor:minor,
     amountMajor:convertedAmount,
     currency,
     reference,
     callbackUrl,
     metadata,
     productName:screening.title,
     description:screening.title,
    });
    const response=await fetch(target,{method:"POST",headers:checkoutRequest.headers,body:checkoutRequest.body,signal:AbortSignal.timeout(15000)});
    const result=await response.json().catch(()=>null);
    const {checkoutUrl:checkoutValue,checkoutId}=parsePaymentCheckoutResponse(checkoutRequest.adapter,response.ok,result,reference);
    if(!response.ok||!checkoutValue){await markProviderHealth(db,provider.id,"unhealthy","Checkout initialization failed.");continue;}
    const checkout=new URL(checkoutValue),allowed=provider.settings?.allowed_checkout_origins;
    if(checkout.protocol!=="https:"||!Array.isArray(allowed)||!allowed.includes(checkout.origin)){await markProviderHealth(db,provider.id,"unhealthy","Provider returned an untrusted checkout URL.");continue;}
    selected=provider;checkoutUrl=checkout.toString();selectedCheckoutId=checkoutId;await markProviderHealth(db,provider.id,'healthy',null);break;
   }catch{await markProviderHealth(db,provider.id,'unhealthy','Checkout provider did not respond.');continue;}
  }
  if(!selected||!checkoutUrl){await db.from("live_payment_orders").update({status:"failed"}).eq("provider_reference",reference);if(earlyBirdReserved)await db.rpc("release_event_early_bird_slot",{p_provider_reference:reference});return json(502,{error:"No configured payment provider accepted checkout. No charge was made."});}
  const {error:updateError}=await db.from("live_payment_orders").update({provider:selected.provider_key,provider_checkout_id:selectedCheckoutId,provider_mode:selected.is_live?"live":"test",metadata:{created_from:"viewer_checkout",guest_checkout:!user,provider_mode:selected.is_live?"live":"test",country_code:countryCode,source_currency:pricingCurrency,base_amount:baseAmount,early_bird_reserved:earlyBirdReserved,checkout_created_at:new Date().toISOString()}}).eq("provider_reference",reference);
  if(updateError)return json(503,{error:"Checkout was created but its order record could not be finalized. Contact support before retrying."});
  return json(200,{success:true,order_id:createdOrder.id,checkoutUrl,reference,screeningTitle:screening.title,amount:convertedAmount,currency,provider:selected.provider_key});
 }catch(error:unknown){
  console.error("process-live-payment",error);
  return json(503,{error:error instanceof Error?error.message:"Checkout is temporarily unavailable."});
 }
});
