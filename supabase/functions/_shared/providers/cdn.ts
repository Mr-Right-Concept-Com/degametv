/** SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE */
import type { ServiceProviderRuntimeConfig } from "../service-provider-fabric.ts";
import {invokeProvider,readPath,requiredString,ProviderAdapterError} from "./runtime.ts";
export type CdnResult={purgeId?:string;url?:string;expiresAt?:string;providerKey:string};
export async function executeCdnOperation(config:ServiceProviderRuntimeConfig,operation:"purge"|"signed_url",payload:Record<string,unknown>):Promise<CdnResult>{
 if(!config.enabled)throw new ProviderAdapterError(503,"PROVIDER_DISABLED");
 const body=await invokeProvider(config,{operation,payload});
 const fields=config.settings.response_fields;
 if(!fields||typeof fields!=="object"||Array.isArray(fields))throw new ProviderAdapterError(503,"PROVIDER_NOT_CONFIGURED");
 const map=fields as Record<string,unknown>, result:CdnResult={providerKey:config.provider_key};
 if(operation==="purge")result.purgeId=requiredString(readPath(body,requiredString(map.purge_id)));
 else {result.url=requiredString(readPath(body,requiredString(map.url)));if(typeof map.expires_at==="string"){const expiry=readPath(body,map.expires_at);if(typeof expiry==="string")result.expiresAt=expiry;}}
 return result;
}
