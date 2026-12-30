import { allowsTestPaymentProviders, providerMatchesRuntimeMode } from "../_shared/payment-provider-mode.js";
import { createClient } from "npm:@supabase/supabase-js@2";
import { loadCentralVaultProviderConfigs } from "../_shared/service-provider-runtime.ts";
const allowTestPaymentProviders = allowsTestPaymentProviders({
  runtimeEnvironment: Deno.env.get("DEGAME_RUNTIME_ENVIRONMENT") ?? null,
  allowTestProviders: Deno.env.get("DEGAME_ALLOW_TEST_PAYMENT_PROVIDERS") ?? null,
  runtimeUrl: Deno.env.get("SUPABASE_URL") ?? null,
  canonicalRuntimeUrl: Deno.env.get("DEGAME_CANONICAL_RUNTIME_URL") ?? null,
});
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"GET, OPTIONS","Content-Type":"application/json","Cache-Control":"no-store"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:cors});
const isRecord=(value:unknown):value is Record<string,unknown>=>value!==null&&typeof value==="object"&&!Array.isArray(value);
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS")return new Response(null,{headers:cors});
 if(req.method!=="GET")return json({error:"Method not allowed."},405);
 const url=Deno.env.get("SUPABASE_URL") ?? null,service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!url||!service)return json({error:"Payment methods are temporarily unavailable."},503);
 const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
 const [{data:catalog,error:catalogError},runtime]=await Promise.all([
  admin.from("public_active_payment_providers").select("provider_key,display_name,supported_currencies,supported_regions,priority"),
  loadCentralVaultProviderConfigs(admin as never,"payments",{onlyEnabled:true,onlyHealthy:true,includeWebhookSecret:true}).catch(()=>null),
 ]);
 if(catalogError||!Array.isArray(catalog)||!Array.isArray(runtime))return json({error:"Payment methods are temporarily unavailable."},503);
 const metadata=new Map(catalog.filter(isRecord).map(row=>[String(row.provider_key),row]));
 const methods=runtime.filter(isRecord).filter(provider=>
  providerMatchesRuntimeMode(provider.is_live,allowTestPaymentProviders)&&
  typeof provider.credential==="string"&&provider.credential.length>0&&
  typeof provider.provider_key==="string"&&metadata.has(provider.provider_key)&&
  isRecord(provider.endpoints)&&isRecord(provider.settings)
 ).flatMap(provider=>{
  const row=metadata.get(String(provider.provider_key))!;
  const endpoints=provider.endpoints as Record<string,unknown>;
  const settings=provider.settings as Record<string,unknown>;
  const currencies=Array.isArray(settings.supported_currencies)?settings.supported_currencies:row.supported_currencies;
  const regions=Array.isArray(settings.supported_regions)?settings.supported_regions:row.supported_regions;
  if(!Array.isArray(currencies)||!currencies.length)return [];
  if(!["checkout_initialize","payment_verify","refund"].every(key=>typeof endpoints[key]==="string"&&(endpoints[key] as string).startsWith("/")&&!(endpoints[key] as string).startsWith("//")))return [];
  return [{
   id:String(provider.provider_key),
   name:typeof row.display_name==="string"?row.display_name:String(provider.provider_key),
   mode:provider.is_live===true?"live":"test",
   available:true,
   supportedCurrencies:currencies.filter((value):value is string=>typeof value==="string"),
   supportedRegions:Array.isArray(regions)?regions.filter((value):value is string=>typeof value==="string"):[],
   priority:Number(row.priority??100),
  }];
 }).sort((a,b)=>a.priority-b.priority||a.id.localeCompare(b.id));
 return json({methods});
});
