/** SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE
 * Caller must complete DeGame entitlement/ownership checks before invoking.
 */
import type { ServiceProviderRuntimeConfig } from "../service-provider-fabric.ts";
import {invokeProvider,readPath,requiredString,ProviderAdapterError} from "./runtime.ts";
export type DrmLicense={licenseToken:string;expiresAt?:string;providerKey:string};
export async function requestDrmLicense(config:ServiceProviderRuntimeConfig,payload:Record<string,unknown>):Promise<DrmLicense>{
 if(!config.enabled)throw new ProviderAdapterError(503,"PROVIDER_DISABLED");
 if(payload.entitlementAuthorized!==true)throw new ProviderAdapterError(503,"PROVIDER_NOT_CONFIGURED");
 const body=await invokeProvider(config,{operation:"license",payload});
 const fields=config.settings.response_fields;
 if(!fields||typeof fields!=="object"||Array.isArray(fields))throw new ProviderAdapterError(503,"PROVIDER_NOT_CONFIGURED");
 const map=fields as Record<string,unknown>,result:DrmLicense={licenseToken:requiredString(readPath(body,requiredString(map.license_token))),providerKey:config.provider_key};
 if(typeof map.expires_at==="string"){const expiry=readPath(body,map.expires_at);if(typeof expiry==="string")result.expiresAt=expiry;}
 return result;
}
