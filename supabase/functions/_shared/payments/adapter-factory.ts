import type { CanonicalPaymentOrder, CanonicalRefund, CheckoutInitialization, NormalizedWebhook, PaymentHealth, PaymentProviderAdapter, RefundResult, RuntimeProviderConfig } from "./provider-fabric.ts";
import { buildPaymentCheckoutRequest, parsePaymentCheckoutResponse } from "../payment-checkout-adapter.ts";
import { buildPaymentVerificationRequest, expectedPaymentSuccessEvent, normalizePaymentWebhookEvent, parsePaymentVerificationResponse, verifyPaymentWebhookSignature } from "../payment-verification-adapter.ts";
import { buildPaymentRefundRequest, parsePaymentRefundResponse } from "../payment-refund-adapter.ts";
import { probeProviderHealth } from "../provider-health-adapter.ts";

const isRecord=(value:unknown):value is Record<string,unknown>=>typeof value==="object"&&value!==null&&!Array.isArray(value);
const endpoint=(config:RuntimeProviderConfig,key:string)=>{const value=config.endpoints[key];if(typeof value!=="string"||!value.startsWith("/")||value.startsWith("//"))throw new Error("PROVIDER_ENDPOINT_NOT_CONFIGURED");return value;};
const normalizedStatus=(value:string):NormalizedWebhook["status"]=>value==="paid"||value==="success"||value==="succeeded"?"paid":value==="failed"||value==="cancelled"?"failed":value==="refunded"?"refunded":value==="pending"?"pending":"unknown";
const fractionDigits=(currency:string)=>new Intl.NumberFormat("en",{style:"currency",currency}).resolvedOptions().maximumFractionDigits??2;
const majorAmount=(minor:number,currency:string)=>minor/Math.pow(10,fractionDigits(currency));
const minorAmount=(major:number,currency:string)=>Math.round(major*Math.pow(10,fractionDigits(currency)));
const healthResponseContract=(settings:Record<string,unknown>)=>{
 const value=settings.health_success_value,type=settings.health_success_type;
 return {
  ...(typeof settings.health_success_path==="string"?{successPath:settings.health_success_path}:{}),
  ...(typeof value==="string"||typeof value==="number"||typeof value==="boolean"?{successValue:value}:{}),
  ...(typeof type==="string"&&["boolean","string","number","array","object"].includes(type)
   ?{successType:type as "boolean"|"string"|"number"|"array"|"object"}:{}),
 };
};

export function createPaymentProviderAdapter(providerKey:string, protocolKey:"paystack"|"stripe"|"flutterwave"|"generic"):PaymentProviderAdapter{
 const protocolSettings=(config:RuntimeProviderConfig)=>({...config.settings,checkout_adapter:protocolKey,verification_adapter:protocolKey,webhook_adapter:protocolKey,refund_adapter:protocolKey});
 const adapter:PaymentProviderAdapter={
  providerKey,
  async initializeCheckout(order:CanonicalPaymentOrder,config:RuntimeProviderConfig):Promise<CheckoutInitialization>{
   if(!config.enabled)throw new Error("PROVIDER_DISABLED");
   if(!config.credential)throw new Error("PROVIDER_NOT_CONFIGURED");
   const request=buildPaymentCheckoutRequest({providerKey,credential:config.credential,settings:protocolSettings(config)},{email:order.email,amountMinor:order.amountMinor,amountMajor:majorAmount(order.amountMinor,order.currency),currency:order.currency,reference:order.reference,callbackUrl:order.callbackUrl,metadata:order.metadata,productName:String(order.metadata.product_name??"DeGame purchase")});
   const url=new URL(endpoint(config,"checkout_initialize"),config.base_url);
   if(url.origin!==new URL(config.base_url).origin)throw new Error("PROVIDER_ENDPOINT_HOST_MISMATCH");
   const response=await fetch(url,{method:"POST",headers:request.headers,body:request.body,signal:AbortSignal.timeout(15000)});
   const payload=await response.json().catch(()=>null);
   const result=parsePaymentCheckoutResponse(request.adapter,response.ok,payload,order.reference);
   if(!result.checkoutUrl)throw new Error("PROVIDER_CHECKOUT_INITIALIZATION_FAILED");
   const checkout=new URL(result.checkoutUrl);
   const allowed=config.settings.allowed_checkout_origins;
   if(checkout.protocol!=="https:"||!Array.isArray(allowed)||!allowed.includes(checkout.origin))throw new Error("PROVIDER_CHECKOUT_URL_NOT_TRUSTED");
   return {redirectUrl:checkout.toString(),clientSecret:null,reference:result.checkoutId??order.reference,providerMetadata:{provider_checkout_id:result.checkoutId}};
  },
  async verifyWebhook(headers:Headers,rawBody:string,config:RuntimeProviderConfig):Promise<NormalizedWebhook>{
   if(!config.enabled||!config.webhook_secret)throw new Error("PROVIDER_NOT_CONFIGURED");
   if(!await verifyPaymentWebhookSignature(protocolSettings(config),providerKey,config.webhook_secret,headers,rawBody))throw new Error("INVALID_WEBHOOK_SIGNATURE");
   const payload:unknown=JSON.parse(rawBody);
   const event=normalizePaymentWebhookEvent(protocolSettings(config),providerKey,payload);
   const data=isRecord(payload)&&isRecord(payload.data)?payload.data:{};
   const object=isRecord(data.object)?data.object:data;
   const amount=Number(object.amount_minor??object.amount??object.amount_total??0);
   const currency=String(object.currency??"").toUpperCase();
   const eventType=event.eventName;
   return {eventType,orderId:null,reference:event.reference??"",amountMinor:protocolKey==="flutterwave"?minorAmount(amount,currency):amount,currency,status:normalizedStatus(eventType===expectedPaymentSuccessEvent(protocolSettings(config),providerKey)?"paid":String(object.status??"pending")),rawId:event.transactionId};
  },
  async verifyTransaction(reference:string,config:RuntimeProviderConfig):Promise<NormalizedWebhook>{
   if(!config.enabled||!config.credential)throw new Error("PROVIDER_NOT_CONFIGURED");
   const request=buildPaymentVerificationRequest({providerKey,settings:protocolSettings(config),baseUrl:config.base_url,endpoint:endpoint(config,"payment_verify"),credential:config.credential,reference});
   const response=await fetch(request.url,{method:request.method,headers:request.headers,...(request.body?{body:request.body}:{}),signal:AbortSignal.timeout(15000)});
   const payload=await response.json().catch(()=>null);
   const result=parsePaymentVerificationResponse(request.adapter,response.ok,payload,reference);
   return {eventType:"transaction.verification",orderId:null,reference,amountMinor:result.amountMinor,currency:result.currency,status:result.verified?"paid":normalizedStatus(result.status),rawId:result.transactionId};
  },
  async initiateRefund(refund:CanonicalRefund,config:RuntimeProviderConfig):Promise<RefundResult>{
   if(!config.enabled||!config.credential)throw new Error("PROVIDER_NOT_CONFIGURED");
   const request=buildPaymentRefundRequest({providerKey,settings:protocolSettings(config),baseUrl:config.base_url,endpoint:endpoint(config,"refund"),credential:config.credential,reference:refund.reference,transactionId:refund.providerTransactionId||refund.reference,amountMinor:refund.amountMinor,amountMajor:majorAmount(refund.amountMinor,refund.currency),currency:refund.currency,reason:refund.reason,refundId:refund.idempotencyKey});
   const response=await fetch(request.url,{method:"POST",headers:request.headers,body:request.body,signal:AbortSignal.timeout(20000)});
   const payload=await response.json().catch(()=>null);
   const result=parsePaymentRefundResponse(request.adapter,response.ok,payload);
   return {accepted:response.ok&&(result.succeeded||result.pending),providerRefundId:result.providerRefundId,status:result.succeeded?"succeeded":result.pending?"pending":"failed"};
  },
  async healthCheck(config:RuntimeProviderConfig|null):Promise<PaymentHealth>{
   if(!config||!config.enabled||!config.credential)return {ok:false,mode:"unconfigured",message:"Provider is disabled or credentials are not configured."};
   try{
    const healthPath=endpoint(config,"health_check");
    const result=await probeProviderHealth({baseUrl:config.base_url,healthPath,credential:config.credential,
     authHeader:typeof config.settings.credential_header==="string"?config.settings.credential_header:"Authorization",
     authPrefix:typeof config.settings.credential_prefix==="string"?config.settings.credential_prefix:"Bearer ",
     ...healthResponseContract(config.settings)});
    return {ok:result.healthy,mode:config.is_live?"live":"test",message:result.healthy?"Provider health check passed.":"Provider health check failed."};
   }catch{return {ok:false,mode:config.is_live?"live":"test",message:"Provider health endpoint is missing or unreachable."};}
  }
 };
 return adapter;
}
