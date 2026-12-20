/** SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE */
import type { ServiceProviderRuntimeConfig } from "../service-provider-fabric.ts";
import { configuredString,invokeProvider,readPath,requiredString,ProviderAdapterError } from "./runtime.ts";
export type FxQuote = {base:string;quote:string;rate:number;fetchedAt:string;providerKey:string};
export async function getFxQuote(config:ServiceProviderRuntimeConfig,base:string,quote:string):Promise<FxQuote>{
 if(!config.enabled)throw new ProviderAdapterError(503,"PROVIDER_DISABLED");
 const response=await invokeProvider(config,{operation:"quote",payload:{base,quote}});
 const fields=config.settings.response_fields;
 if(!fields||typeof fields!=="object"||Array.isArray(fields))throw new ProviderAdapterError(503,"PROVIDER_NOT_CONFIGURED");
 const map=fields as Record<string,unknown>;
 const rate=readPath(response,requiredString(map.rate));
 const timestamp=readPath(response,typeof map.fetched_at==="string"?map.fetched_at:"");
 if(typeof rate!=="number"||!Number.isFinite(rate)||rate<=0)throw new ProviderAdapterError(502,"PROVIDER_RESPONSE_INVALID");
 return {base:requiredString(readPath(response,requiredString(map.base))),quote:requiredString(readPath(response,requiredString(map.quote))),rate,fetchedAt:typeof timestamp==="string"?timestamp:new Date().toISOString(),providerKey:config.provider_key};
}
