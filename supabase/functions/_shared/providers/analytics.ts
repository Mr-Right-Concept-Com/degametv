/** SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE */
import type { ServiceProviderRuntimeConfig } from "../service-provider-fabric.ts";
import {invokeProvider,readPath,ProviderAdapterError} from "./runtime.ts";
export type AnalyticsIngest={accepted:boolean;eventId?:string;providerKey:string};
export async function ingestAnalyticsEvent(config:ServiceProviderRuntimeConfig,payload:Record<string,unknown>):Promise<AnalyticsIngest>{
 if(!config.enabled)throw new ProviderAdapterError(503,"PROVIDER_DISABLED");
 const body=await invokeProvider(config,{operation:"ingest",payload});
 const fields=config.settings.response_fields;
 if(!fields||typeof fields!=="object"||Array.isArray(fields))throw new ProviderAdapterError(503,"PROVIDER_NOT_CONFIGURED");
 const map=fields as Record<string,unknown>,accepted=readPath(body,typeof map.accepted==="string"?map.accepted:"");
 if(typeof accepted!=="boolean")throw new ProviderAdapterError(502,"PROVIDER_RESPONSE_INVALID");
 const result:AnalyticsIngest={accepted,providerKey:config.provider_key};
 if(typeof map.event_id==="string"){const id=readPath(body,map.event_id);if(typeof id==="string")result.eventId=id;}
 return result;
}
