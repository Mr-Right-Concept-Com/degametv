import type { TypedSupabaseClient } from "../supabase.ts";
import { loadCentralVaultProviderConfigs } from "../service-provider-runtime.ts";
import { allowsTestPaymentProviders, providerMatchesRuntimeMode } from "../payment-provider-mode.js";
import type { PaymentProviderAdapter, RuntimeProviderConfig } from "./provider-fabric.ts";
import { paystackPaymentAdapter } from "./paystack.ts";
import { stripePaymentAdapter } from "./stripe.ts";
import { flutterwavePaymentAdapter } from "./flutterwave.ts";
import { mobileMoneyPaymentAdapter } from "./mobile_money.ts";

export const paymentProviderAdapters = new Map<string,PaymentProviderAdapter>([
 ["paystack",paystackPaymentAdapter],
 ["stripe",stripePaymentAdapter],
 ["flutterwave",flutterwavePaymentAdapter],
 ["mobile_money",mobileMoneyPaymentAdapter],
]);

const isRecord=(value:unknown):value is Record<string,unknown>=>typeof value==="object"&&value!==null&&!Array.isArray(value);

/** Reads provider routing metadata from the canonical binding table and resolves
 * payment credentials and webhook secrets exclusively from DeGame Central Vault.
 */
export async function loadPaymentProviderRegistry(
 db:TypedSupabaseClient,
 options:{runtimeEnvironment:string|null;allowTestProviders:string|null;runtimeUrl:string|null;canonicalRuntimeUrl:string|null},
):Promise<RuntimeProviderConfig[]>{
 const allowTest=allowsTestPaymentProviders(options);
 const providers=await loadCentralVaultProviderConfigs(db,"payments",{onlyEnabled:true,onlyHealthy:true,includeWebhookSecret:true});
 return providers.flatMap(provider=>{
  if(!providerMatchesRuntimeMode(provider.is_live,allowTest)||!provider.credential.trim()||!provider.webhook_secret?.trim())return [];
  const settings=isRecord(provider.settings)?provider.settings:{};
  const endpoints=isRecord(provider.endpoints)?provider.endpoints:{};
  return [{
   id:provider.id,provider_key:provider.provider_key,enabled:true,is_live:provider.is_live,
   priority:provider.priority,
   is_default:settings.is_default===true,
   supported_currencies:Array.isArray(settings.supported_currencies)?settings.supported_currencies.filter((v):v is string=>typeof v==="string"):[],
   supported_regions:Array.isArray(settings.supported_regions)?settings.supported_regions.filter((v):v is string=>typeof v==="string"):[],
   health_status:provider.health_status,base_url:provider.base_url??"",
   endpoints,settings,credential:provider.credential,webhook_secret:provider.webhook_secret,
  } satisfies RuntimeProviderConfig];
 }).sort((a,b)=>Number(b.is_default)-Number(a.is_default)||a.priority-b.priority||a.provider_key.localeCompare(b.provider_key));
}


/** Loads the retained Central Vault credentials for an existing payment rail.
 * Unlike loadPaymentProviderRegistry, this deliberately does not filter on
 * enabled or health_status: historical verification must survive DRAINING,
 * DISABLED and unhealthy states. Removed bindings and missing secrets fail closed.
 */
export async function loadHistoricalPaymentProvider(
 db:TypedSupabaseClient,
 providerKey:string,
 mode:"test"|"live",
):Promise<RuntimeProviderConfig|null>{
 let provider;
 try{
  const providers=await loadCentralVaultProviderConfigs(db,"payments",{providerKey,includeWebhookSecret:true});
  provider=providers[0];
 }catch{return null;}
 if(!provider||provider.is_live!==(mode==="live")||!provider.credential.trim()||!provider.webhook_secret?.trim())return null;
 const settings=isRecord(provider.settings)?provider.settings:{};
 const endpoints=isRecord(provider.endpoints)?provider.endpoints:{};
 return {
  id:provider.id,provider_key:providerKey,enabled:provider.enabled,is_live:provider.is_live,
  priority:provider.priority,is_default:settings.is_default===true,
  supported_currencies:Array.isArray(settings.supported_currencies)?settings.supported_currencies.filter((v):v is string=>typeof v==="string"):[],
  supported_regions:Array.isArray(settings.supported_regions)?settings.supported_regions.filter((v):v is string=>typeof v==="string"):[],
  health_status:provider.health_status,base_url:provider.base_url??"",
  endpoints,settings,credential:provider.credential,webhook_secret:provider.webhook_secret,
 };
}
