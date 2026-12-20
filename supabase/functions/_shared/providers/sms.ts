/** SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE */
import type { ServiceProviderRuntimeConfig } from "../service-provider-fabric.ts";
import {invokeProvider,readPath,requiredString,ProviderAdapterError} from "./runtime.ts";
export type MessageDispatch={messageId:string;status:string;providerKey:string};
export async function sendSms(config:ServiceProviderRuntimeConfig,payload:Record<string,unknown>,idempotencyKey:string):Promise<MessageDispatch>{
 if(!config.enabled)throw new ProviderAdapterError(503,"PROVIDER_DISABLED");
 if(!idempotencyKey.trim())throw new ProviderAdapterError(503,"PROVIDER_NOT_CONFIGURED");
 const body=await invokeProvider(config,{operation:"send",payload,idempotencyKey});
 const fields=config.settings.response_fields;
 if(!fields||typeof fields!=="object"||Array.isArray(fields))throw new ProviderAdapterError(503,"PROVIDER_NOT_CONFIGURED");
 const map=fields as Record<string,unknown>;
 return {messageId:requiredString(readPath(body,requiredString(map.message_id))),status:requiredString(readPath(body,requiredString(map.status))),providerKey:config.provider_key};
}
