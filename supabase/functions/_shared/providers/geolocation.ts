/** SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE
 * Only a caller-supplied IP is sent; callers must apply retention and consent policy.
 */
import type { ServiceProviderRuntimeConfig } from "../service-provider-fabric.ts";
import {invokeProvider,readPath,requiredString,ProviderAdapterError} from "./runtime.ts";
export type GeoResult={countryCode:string;region?:string;currencyHint?:string;providerKey:string};
export async function locateIp(config:ServiceProviderRuntimeConfig,ip:string):Promise<GeoResult>{
 if(!config.enabled)throw new ProviderAdapterError(503,"PROVIDER_DISABLED");
 if(!ip.trim())throw new ProviderAdapterError(503,"PROVIDER_NOT_CONFIGURED");
 const body=await invokeProvider(config,{operation:"lookup",payload:{ip}});
 const fields=config.settings.response_fields;
 if(!fields||typeof fields!=="object"||Array.isArray(fields))throw new ProviderAdapterError(503,"PROVIDER_NOT_CONFIGURED");
 const map=fields as Record<string,unknown>,result:GeoResult={countryCode:requiredString(readPath(body,requiredString(map.country_code))).toUpperCase(),providerKey:config.provider_key};
 if(!/^[A-Z]{2}$/.test(result.countryCode))throw new ProviderAdapterError(502,"PROVIDER_RESPONSE_INVALID");
 for(const [source,target] of [["region","region"],["currency_hint","currencyHint"]] as const){if(typeof map[source]==="string"){const value=readPath(body,map[source] as string);if(typeof value==="string")result[target]=value;}}
 return result;
}
