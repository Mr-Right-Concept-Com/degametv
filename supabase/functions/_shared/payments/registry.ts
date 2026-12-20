import type { TypedSupabaseClient } from "../supabase.ts";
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

type RuntimeSecretRow={provider_key:string;is_live:boolean;base_url:string;endpoints:Record<string,unknown>;settings:Record<string,unknown>;credential:string;webhook_secret:string|null};
const isRecord=(value:unknown):value is Record<string,unknown>=>typeof value==="object"&&value!==null&&!Array.isArray(value);

/** Reads the existing Vault-backed service-provider runtime RPC and joins only
 * non-secret routing metadata from the canonical provider binding table.
 */
export async function loadPaymentProviderRegistry(
 db:TypedSupabaseClient,
 options:{runtimeEnvironment:string|null;allowTestProviders:string|null;runtimeUrl:string|null;canonicalRuntimeUrl:string|null},
):Promise<RuntimeProviderConfig[]>{
 const allowTest=allowsTestPaymentProviders(options);
 const [{data:secrets,error:secretError},{data:metadata,error:metadataError}]=await Promise.all([
  db.rpc("get_service_provider_runtime_config",{p_capability:"payments"}),
  db.from("service_provider_bindings").select("id,provider_key,enabled,is_live,priority,is_default,supported_currencies,supported_regions,health_status,base_url,endpoints,settings,display_name,config_public").eq("capability","payments").is("removed_at",null),
 ]);
 if(secretError||metadataError||!Array.isArray(secrets)||!Array.isArray(metadata))throw new Error("PAYMENT_PROVIDER_REGISTRY_UNAVAILABLE");
 const byKey=new Map<string,Record<string,unknown>>();
 for(const row of metadata)if(isRecord(row)&&typeof row.provider_key==="string")byKey.set(row.provider_key,row);
 return secrets.flatMap((secret:unknown)=>{
  if(!isRecord(secret)||typeof secret.provider_key!=="string"||typeof secret.credential!=="string")return [];
  const row=byKey.get(secret.provider_key);
  if(!row||row.enabled!==true||row.health_status!=="healthy"||!providerMatchesRuntimeMode(secret.is_live,allowTest))return [];
  const settings=isRecord(row.settings)?row.settings:{};
  const endpoints=isRecord(secret.endpoints)?secret.endpoints:{};
  return [{
   id:String(row.id),provider_key:secret.provider_key,enabled:true,is_live:secret.is_live===true,
   priority:Number.isInteger(row.priority)?Number(row.priority):10000,
   is_default:row.is_default===true||settings.is_default===true,
   supported_currencies:Array.isArray(settings.supported_currencies)?settings.supported_currencies.filter((v):v is string=>typeof v==="string"):Array.isArray(row.supported_currencies)?row.supported_currencies.filter((v):v is string=>typeof v==="string"):[],
   supported_regions:Array.isArray(settings.supported_regions)?settings.supported_regions.filter((v):v is string=>typeof v==="string"):Array.isArray(row.supported_regions)?row.supported_regions.filter((v):v is string=>typeof v==="string"):[],
   health_status:String(row.health_status),base_url:String(secret.base_url??""),
   endpoints,settings,credential:secret.credential,
   webhook_secret:typeof secret.webhook_secret==="string"?secret.webhook_secret:"",
  } satisfies RuntimeProviderConfig];
 }).sort((a,b)=>Number(b.is_default)-Number(a.is_default)||a.priority-b.priority||a.provider_key.localeCompare(b.provider_key));
}
