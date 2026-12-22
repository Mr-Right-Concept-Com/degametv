/** SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE. Not executed in this source batch. */
import type { ServiceProviderRuntimeConfig } from "../service-provider-fabric.ts";
import { ProviderAdapterError } from "./runtime.ts";
import { getFxQuote } from "./fx.ts";
import { executeCdnOperation } from "./cdn.ts";
import { requestDrmLicense } from "./drm.ts";
import { sendSms } from "./sms.ts";
import { sendPush } from "./push.ts";
import { locateIp } from "./geolocation.ts";
import { ingestAnalyticsEvent } from "./analytics.ts";

const config=(overrides:Partial<ServiceProviderRuntimeConfig>={}):ServiceProviderRuntimeConfig=>({
 id:"test",capability:"fx_rates",provider_key:"configurable",enabled:true,is_live:false,priority:1,
 health_status:"healthy",base_url:"https://provider.invalid",endpoints:{
  quote:{path:"/quote",method:"POST",auth_header:"Authorization",auth_scheme:"Bearer"},
  purge:{path:"/purge",method:"POST",auth_header:"Authorization"},
  signed_url:{path:"/signed",method:"POST",auth_header:"Authorization"},
  license:{path:"/license",method:"POST",auth_header:"Authorization"},
  send:{path:"/send",method:"POST",auth_header:"Authorization"},
  lookup:{path:"/lookup",method:"POST",auth_header:"Authorization"},
  ingest:{path:"/ingest",method:"POST",auth_header:"Authorization"},
 },settings:{response_fields:{base:"base",quote:"quote",rate:"rate",purge_id:"id",url:"url",license_token:"token",message_id:"id",status:"status",country_code:"country",accepted:"accepted"},idempotency_header:"Idempotency-Key"},
 credential:"vault-runtime-secret",...overrides,
});
const operations=[
 (c:ServiceProviderRuntimeConfig)=>getFxQuote(c,"USD","NGN"),
 (c:ServiceProviderRuntimeConfig)=>executeCdnOperation(c,"purge",{}),
 (c:ServiceProviderRuntimeConfig)=>requestDrmLicense(c,{entitlementAuthorized:true}),
 (c:ServiceProviderRuntimeConfig)=>sendSms(c,{},"idempotency"),
 (c:ServiceProviderRuntimeConfig)=>sendPush(c,{},"idempotency"),
 (c:ServiceProviderRuntimeConfig)=>locateIp(c,"203.0.113.1"),
 (c:ServiceProviderRuntimeConfig)=>ingestAnalyticsEvent(c,{event:"test"}),
];
for(const [index,operation] of operations.entries()){
 Deno.test("adapter "+index+" fails closed when provider is disabled",async()=>{
  try{await operation(config({enabled:false}));throw new Error("Expected provider rejection.");}
  catch(error){if(!(error instanceof ProviderAdapterError)||error.status!==503||error.code!=="PROVIDER_DISABLED")throw error;}
 });
 Deno.test("adapter "+index+" rejects missing Vault credential",async()=>{
  try{await operation(config({credential:""}));throw new Error("Expected missing-secret rejection.");}
  catch(error){if(!(error instanceof ProviderAdapterError)||error.status!==503||error.code!=="PROVIDER_NOT_CONFIGURED")throw error;}
 });
 Deno.test("adapter "+index+" rejects missing API base URL",async()=>{
  try{await operation(config({base_url:null}));throw new Error("Expected missing-base-url rejection.");}
  catch(error){if(!(error instanceof ProviderAdapterError)||error.status!==503||error.code!=="PROVIDER_NOT_CONFIGURED")throw error;}
 });
}
