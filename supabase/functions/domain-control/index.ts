import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";
import { resolveServiceProviderCandidates, type ServiceProviderRuntimeConfig } from "../_shared/service-provider-fabric.ts";
import { loadCentralVaultProviderConfig, loadCentralVaultProviderConfigs } from "../_shared/service-provider-runtime.ts";
import { allowsTestPaymentProviders } from "../_shared/payment-provider-mode.js";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type, x-domain-control-secret","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(status:number,body:Record<string,unknown>)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json","Cache-Control":"no-store"}});
const Slug=z.string().trim().toLowerCase().regex(/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/).refine(v=>!["api","admin","studio","watch","app","cdn","auth","www","mail","support","status","checkout","billing"].includes(v));
const Body=z.discriminatedUnion("action",[
 z.object({action:z.literal("reserve_slug"),contentId:z.string().uuid(),slug:Slug,branding:z.record(z.unknown()).optional(),seo:z.record(z.unknown()).optional()}).strict(),
 z.object({action:z.literal("register_custom_domain"),contentId:z.string().uuid(),hostname:z.string().trim().toLowerCase().min(4).max(253)}).strict(),
 z.object({action:z.literal("verify_dns"),domainId:z.string().uuid()}).strict(),
 z.object({action:z.literal("resolve"),hostname:z.string().min(1).max(253)}).strict(),
 z.object({action:z.literal("admin_list")}).strict(),
 z.object({action:z.literal("admin_suspend"),domainId:z.string().uuid(),reason:z.string().trim().min(5).max(1000)}).strict(),
 z.object({action:z.literal("ssl_sync"),providerKey:z.string().min(2).max(80),domainId:z.string().uuid(),state:z.enum(["PROVISIONING_SSL","ACTIVE","FAILED","SUSPENDED"]),certificateExpiresAt:z.string().datetime().optional(),error:z.string().max(500).optional()}).strict(),
]);
const allowTestProviders=allowsTestPaymentProviders({
 runtimeEnvironment:Deno.env.get("DEGAME_RUNTIME_ENVIRONMENT"),
 allowTestProviders:Deno.env.get("DEGAME_ALLOW_TEST_PAYMENT_PROVIDERS"),
 runtimeUrl:Deno.env.get("SUPABASE_URL"),
 canonicalRuntimeUrl:Deno.env.get("DEGAME_CANONICAL_RUNTIME_URL"),
});
const hash=async(v:string)=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(v)))].map(x=>x.toString(16).padStart(2,"0")).join("");
const hex=(v:ArrayBuffer)=>[...new Uint8Array(v)].map(x=>x.toString(16).padStart(2,"0")).join("");
const providerUrl=(base:string,path:string)=>{if(!path.startsWith("/")||path.startsWith("//"))throw new Error("domain_provider_endpoint_invalid");const u=new URL(path,base);if(u.origin!==new URL(base).origin)throw new Error("domain_provider_endpoint_invalid");return u.toString();};
const DnsResponse=z.object({answers:z.array(z.object({type:z.string().optional(),data:z.string()}))});
const dns=async(db:ReturnType<typeof createClient>,name:string,type:"TXT"|"CNAME"|"A"):Promise<string[]>=>{
 const bindings=await loadCentralVaultProviderConfigs(db as never,"dns_resolution").catch(()=>null);
 if(!Array.isArray(bindings))throw new Error("dns_provider_unavailable");
 const providers=resolveServiceProviderCandidates(bindings,{capability:"dns_resolution",mode:allowTestProviders?"test":"live",requireHealth:true});
 const provider=providers.find(item=>typeof item.base_url==="string"&&typeof item.endpoints?.resolve==="string");
 if(!provider||typeof provider.base_url!=="string"||typeof provider.endpoints?.resolve!=="string")throw new Error("dns_provider_unavailable");
 const settings=(provider.settings&&typeof provider.settings==="object"?provider.settings:{}) as Record<string,unknown>;
 const credential=typeof provider.credential==="string"?provider.credential:null;
 const method=typeof settings.resolve_method==="string"?settings.resolve_method.toUpperCase():"POST";
 const credentialHeader=typeof settings.credential_header==="string"?settings.credential_header:"Authorization";
 const credentialPrefix=typeof settings.credential_prefix==="string"?settings.credential_prefix:"Bearer ";
 if(!["GET","POST"].includes(method)||!/^[A-Za-z0-9-]{1,80}$/.test(credentialHeader))throw new Error("dns_provider_configuration_invalid");
 const headers:Record<string,string>={"Accept":"application/json"};
 if(method==="POST")headers["Content-Type"]="application/json";
 if(credential)headers[credentialHeader]=credentialPrefix+credential;
 const endpoint=new URL(providerUrl(provider.base_url,provider.endpoints.resolve as string));
 let requestBody:string|undefined;
 if(method==="GET"){
  endpoint.searchParams.set(typeof settings.query_name_parameter==="string"?settings.query_name_parameter:"name",name);
  endpoint.searchParams.set(typeof settings.query_type_parameter==="string"?settings.query_type_parameter:"type",type);
 }else requestBody=JSON.stringify({name,type});
 const response=await fetch(endpoint.toString(),{method,headers,body:requestBody,redirect:"manual",signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw new Error("dns_provider_unavailable");
 const payload=await response.json();
 const path=typeof settings.response_answers_path==="string"?settings.response_answers_path:"answers";
 const answers=path.split(".").reduce((value:unknown,key:string)=>value&&typeof value==="object"?(value as Record<string,unknown>)[key]:undefined,payload);
 if(!Array.isArray(answers))throw new Error("dns_response_invalid");
 const normalized=answers.map((answer:unknown)=>typeof answer==="string"?{data:answer}:answer).filter((answer:unknown)=>answer&&typeof answer==="object") as Array<{type?:string|number;data?:string}>;
 if(normalized.some(answer=>typeof answer.data!=="string"))throw new Error("dns_response_invalid");
 return normalized.filter(answer=>!answer.type||String(answer.type).toUpperCase()===type||({1:"A",5:"CNAME",16:"TXT"} as Record<number,string>)[Number(answer.type)]===type).map(answer=>(answer.data as string).replace(/^"|"$/g,"").replace(/\\.$/,"").toLowerCase());
};
type DomainConfig={rootDomain:string;verificationRecordPrefix:string;routingTarget:string|null};
const domainConfig=async(db:ReturnType<typeof createClient>):Promise<DomainConfig>=>{
 const {data,error}=await (db as never as {from:(table:string)=>{select:(columns:string)=>{in:(column:string,values:string[])=>Promise<{data:unknown;error:unknown}>}}}).from("platform_settings").select("setting_key,setting_value").in("setting_key",["public_site_url","domain_settings"]);
 if(error)throw new Error("domain_configuration_unavailable");
 const rows=Array.isArray(data)?data as Array<{setting_key:string;setting_value:unknown}>:[];
 const site=rows.find((row:{setting_key:string})=>row.setting_key==="public_site_url")?.setting_value;
 const settings=rows.find((row:{setting_key:string})=>row.setting_key==="domain_settings")?.setting_value;
 if(typeof site!=="string")throw new Error("canonical_public_site_url_missing");
 const origin=new URL(site);if(origin.protocol!=="https:"||origin.username||origin.password)throw new Error("canonical_public_site_url_invalid");
 const cfg=settings&&typeof settings==="object"&&!Array.isArray(settings)?settings as Record<string,unknown>:{};
 const rootDomain=origin.hostname.toLowerCase().replace(/^www\./,"");
 const verificationRecordPrefix=typeof cfg.verificationRecordPrefix==="string"?cfg.verificationRecordPrefix:"_domain-verification";
 const routingTarget=typeof cfg.routingTarget==="string"?cfg.routingTarget.trim().toLowerCase().replace(/\.$/,""):rootDomain;
 if(!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(verificationRecordPrefix))throw new Error("domain_settings_invalid");
 if(routingTarget&&!(/^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(routingTarget)||/^((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/.test(routingTarget)))throw new Error("domain_routing_target_invalid");
 return {rootDomain,verificationRecordPrefix,routingTarget};
};
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return json(405,{error:"Method not allowed."});
 const url=Deno.env.get("SUPABASE_URL"),service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),anon=Deno.env.get("SUPABASE_ANON_KEY");
 if(!url||!service||!anon)return json(503,{error:"Domain control is not configured."});
 const rawBody=await req.text();let body:unknown;try{body=JSON.parse(rawBody);}catch{return json(400,{error:"Request body must be valid JSON."});}const input=Body.safeParse(body);if(!input.success)return json(400,{error:"Invalid domain request.",issues:input.error.flatten()});
 const db=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}}),p=input.data;
 if(p.action==="ssl_sync"){
  const provider=await loadCentralVaultProviderConfig(db as never,"domain_ssl",p.providerKey,{includeWebhookSecret:true}).catch(()=>null);
  if(!provider?.webhook_secret)return json(401,{error:"No matching SSL provider webhook secret is configured in DeGame Central Vault."});
  const settings=(provider.settings&&typeof provider.settings==="object"?provider.settings:{}) as Record<string,unknown>;
  const signatureHeader=typeof settings.webhook_signature_header==="string"?settings.webhook_signature_header:"x-domain-signature";
  const signaturePrefix=typeof settings.webhook_signature_prefix==="string"?settings.webhook_signature_prefix:"sha256=";
  const signatureAlgorithm=typeof settings.webhook_signature_algorithm==="string"?settings.webhook_signature_algorithm.toUpperCase():"SHA-256";
  if(!/^[A-Za-z0-9-]{1,80}$/.test(signatureHeader)||!["SHA-256","SHA-512"].includes(signatureAlgorithm))return json(503,{error:"SSL webhook adapter configuration is invalid."});
  let signature=req.headers.get(signatureHeader)??"";
  if(signaturePrefix&&signature.startsWith(signaturePrefix))signature=signature.slice(signaturePrefix.length);
  signature=signature.toLowerCase();
  const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(provider.webhook_secret),{name:"HMAC",hash:signatureAlgorithm},false,["sign"]);
  const expected=hex(await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(rawBody)));
  let difference=signature.length^expected.length;for(let i=0;i<Math.max(signature.length,expected.length);i++)difference|=(signature.charCodeAt(i)||0)^(expected.charCodeAt(i)||0);
  if(!signature||difference!==0)return json(401,{error:"Domain provider webhook signature is invalid."});
  const {data:current,error:currentError}=await db.from("release_domains").select("id,verification_status").eq("id",p.domainId).maybeSingle();
  if(currentError||!current)return json(404,{error:"Domain registration not found."});
  if(p.state!=="PROVISIONING_SSL"&&current.verification_status!=="PROVISIONING_SSL"&&current.verification_status!=="ACTIVE")return json(409,{error:"SSL callback is not valid for the current domain lifecycle state."});
  if(p.state==="ACTIVE"&&!p.certificateExpiresAt)return json(422,{error:"An active SSL callback must include certificate expiry."});
  const {error}=await db.from("release_domains").update({verification_status:p.state,status:p.state==="ACTIVE"?"active":p.state==="SUSPENDED"?"suspended":"pending_dns",ssl_status:p.state.toLowerCase(),ssl_certificate_expires_at:p.certificateExpiresAt??null,verification_error:p.error??null,updated_at:new Date().toISOString()}).eq("id",p.domainId);
  return error?json(503,{error:"SSL state could not be persisted."}):json(200,{success:true,status:p.state});
 }
 const auth=req.headers.get("Authorization");
 if(!auth?.startsWith("Bearer "))return json(401,{error:"Authentication required."});
 const caller=createClient(url,anon,{global:{headers:{Authorization:auth}},auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error:authError}=await caller.auth.getUser();if(authError||!user)return json(401,{error:"Invalid session."});
 if(p.action==="admin_list"||p.action==="admin_suspend"){
  const {data:roles}=await db.from("user_roles").select("role").eq("user_id",user.id).in("role",["super_admin","platform_admin"]).limit(1);
  if(!roles?.length)return json(403,{error:"God Mode administrator permission is required."});
  if(p.action==="admin_list"){
   const {data,error}=await db.from("release_domains").select("id,content_id,hostname,domain_kind,status,verification_status,ssl_status,verified_at,ssl_certificate_expires_at,verification_error,updated_at").order("updated_at",{ascending:false}).limit(200);
   return error?json(503,{error:"Domain registry could not be loaded."}):json(200,{success:true,domains:data??[]});
  }
  const {error}=await db.from("release_domains").update({status:"suspended",verification_status:"SUSPENDED",ssl_status:"suspended",verification_error:p.reason,updated_at:new Date().toISOString()}).eq("id",p.domainId);
  if(error)return json(503,{error:"Domain suspension could not be saved."});
  await db.from("audit_logs").insert({user_id:user.id,action:"production.domain.suspended",entity_type:"release_domain",entity_id:p.domainId,new_data:{reason:p.reason}});
  return json(200,{success:true,status:"SUSPENDED"});
 }
 if(p.action==="resolve"){
  const {data,error}=await db.rpc("resolve_release_domain",{p_hostname:p.hostname.toLowerCase().replace(/:\d+$/,"")});
  if(error)return json(503,{error:"Hostname resolution failed."});
  return json(200,{success:true,production:Array.isArray(data)?data[0]??null:data??null});
 }
 if(p.action==="reserve_slug"||p.action==="register_custom_domain"){
  const {data:content,error}=await db.from("content").select("id,creator_id,tenant_id,slug,title,status").eq("id",p.contentId).eq("creator_id",user.id).maybeSingle();
  if(error||!content)return json(404,{error:"Production not found or not owned by this creator."});
  if(p.action==="reserve_slug"){
   const config=await domainConfig(db as never).catch(()=>null);if(!config)return json(503,{error:"Canonical domain settings are incomplete."});
   const hostname=p.slug+"."+config.rootDomain;
   const {data:collision}=await db.from("release_domains").select("id").eq("hostname",hostname).neq("content_id",p.contentId).maybeSingle();
   if(collision)return json(409,{error:"This production slug is already reserved."});
   const {data:domain,error:saveError}=await db.from("release_domains").upsert({tenant_id:content.tenant_id,content_id:content.id,subdomain:p.slug,hostname,domain_kind:"platform_subdomain",status:"active",verification_status:"ACTIVE",ssl_status:"managed",branding:p.branding??{},seo_metadata:p.seo??{},updated_at:new Date().toISOString()},{onConflict:"content_id,domain_kind"}).select("id,hostname,status,verification_status").single();
   return saveError?json(409,{error:"Slug could not be reserved."}):json(200,{success:true,domain});
  }
  const host=p.hostname.toLowerCase().replace(/\.$/,"");
  const config=await domainConfig(db as never).catch(()=>null);if(!config)return json(503,{error:"Canonical domain settings are incomplete."});
  if(host.includes("/")||host.includes(":")||host===config.rootDomain||host.endsWith("."+config.rootDomain)||!host.includes(".")||!(/^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host)))return json(400,{error:"A valid external custom domain is required."});
  const dnsTarget=config.routingTarget;if(!dnsTarget)return json(503,{error:"Custom-domain routing target is not configured."});

  const token=crypto.randomUUID()+"."+crypto.randomUUID(),tokenHash=await hash(token);
  const {data:domain,error:saveError}=await db.from("release_domains").upsert({tenant_id:content.tenant_id,content_id:content.id,subdomain:content.slug,hostname:host,domain_kind:"custom_domain",status:"pending_dns",verification_status:"PENDING_DNS",verification_token_hash:tokenHash,dns_target:dnsTarget,ssl_status:"not_requested",updated_at:new Date().toISOString()},{onConflict:"content_id,domain_kind"}).select("id,hostname,verification_status,dns_target").single();
  if(saveError)return json(409,{error:"Custom domain could not be registered."});
  const routingType=/^\d{1,3}(?:\.\d{1,3}){3}$/.test(domain.dns_target)?"A":"CNAME";
  return json(201,{success:true,domain,verificationRecord:{type:"TXT",name:config.verificationRecordPrefix+"."+host,value:token},routingRecord:{type:routingType,name:host,value:domain.dns_target}});
 }
 const {data:domain,error:domainError}=await db.from("release_domains").select("id,content_id,hostname,verification_token_hash,dns_target,domain_kind").eq("id",p.domainId).maybeSingle();
 if(domainError||!domain)return json(404,{error:"Domain registration not found."});
 const {data:owned}=await db.from("content").select("id").eq("id",domain.content_id).eq("creator_id",user.id).maybeSingle();
 const {data:adminRoles}=await db.from("user_roles").select("role").eq("user_id",user.id).in("role",["super_admin","platform_admin"]).limit(1);
 if(!owned&&!adminRoles?.length)return json(403,{error:"You cannot verify another creator's domain."});
 if(domain.domain_kind!=="custom_domain"||!domain.verification_token_hash)return json(409,{error:"This domain does not require custom DNS verification."});
 try{
  const config=await domainConfig(db as never);
  const callbackUrl=new URL("/functions/v1/domain-control",url).toString();
  const [txt,cnames,ips]=await Promise.all([dns(db as never,config.verificationRecordPrefix+"."+domain.hostname,"TXT"),dns(db as never,domain.hostname,"CNAME"),dns(db as never,domain.hostname,"A")]);
  const txtHashes=await Promise.all(txt.map(v=>hash(v)));
  const tokenVerified=txtHashes.includes(domain.verification_token_hash);
  const target=(domain.dns_target??"").toLowerCase().replace(/\.$/,"");
  const routeVerified=cnames.includes(target)||ips.includes(target);
  if(!tokenVerified||!routeVerified){
   await db.from("release_domains").update({verification_status:"VERIFYING",last_verification_at:new Date().toISOString(),verification_error:!tokenVerified?"TXT ownership record not found.":"CNAME/A target does not match platform target.",updated_at:new Date().toISOString()}).eq("id",domain.id);
   return json(409,{success:false,verified:false,txtVerified:tokenVerified,routeVerified});
  }
  await db.from("release_domains").update({verification_status:"VERIFYING",last_verification_at:new Date().toISOString(),verified_at:new Date().toISOString(),verification_error:null,updated_at:new Date().toISOString()}).eq("id",domain.id);
  const providerRows=await loadCentralVaultProviderConfigs(db as never,"domain_ssl").catch(()=>null);
  const sslProviders=Array.isArray(providerRows)?resolveServiceProviderCandidates(providerRows,{capability:"domain_ssl",mode:allowTestProviders?"test":"live",requireHealth:true}):[];
  const provider=sslProviders[0];
  if(!provider?.credential||typeof provider.base_url!=="string"||typeof provider.endpoints?.add_domain!=="string"){await db.from("release_domains").update({verification_error:"DNS is verified, but no complete domain_ssl provider binding is configured.",updated_at:new Date().toISOString()}).eq("id",domain.id);return json(503,{error:"DNS is verified, but no complete domain_ssl provider binding is configured. Domain remains non-active."});}
  await db.from("release_domains").update({verification_status:"PROVISIONING_SSL",ssl_status:"provisioning",last_verification_at:new Date().toISOString(),verified_at:new Date().toISOString(),verification_error:null,updated_at:new Date().toISOString()}).eq("id",domain.id);
  const sslSettings=(provider.settings&&typeof provider.settings==="object"?provider.settings:{}) as Record<string,unknown>;
  const credentialHeader=typeof sslSettings.credential_header==="string"?sslSettings.credential_header:"Authorization";
  const credentialPrefix=typeof sslSettings.credential_prefix==="string"?sslSettings.credential_prefix:"Bearer ";
  const idempotencyHeader=typeof sslSettings.idempotency_header==="string"?sslSettings.idempotency_header:"Idempotency-Key";
  const provisionMethod=typeof sslSettings.provision_method==="string"?sslSettings.provision_method.toUpperCase():"POST";
  if(!/^[A-Za-z0-9-]{1,80}$/.test(credentialHeader)||!/^[A-Za-z0-9-]{1,80}$/.test(idempotencyHeader)||!["POST","PUT"].includes(provisionMethod))return json(503,{error:"SSL provider adapter configuration is invalid."});
  const provisionHeaders:Record<string,string>={"Content-Type":"application/json","Accept":"application/json",[idempotencyHeader]:"degame-domain:"+domain.id};
  if(credentialHeader!=="")provisionHeaders[credentialHeader]=credentialPrefix+(typeof provider.credential==="string"?provider.credential:"");
  if(sslSettings.provision_headers&&typeof sslSettings.provision_headers==="object"&&!Array.isArray(sslSettings.provision_headers)){
   for(const [key,value] of Object.entries(sslSettings.provision_headers as Record<string,unknown>)){if(!/^[A-Za-z0-9-]{1,80}$/.test(key)||typeof value!=="string")return json(503,{error:"SSL provider adapter headers are invalid."});provisionHeaders[key]=value;}
  }
  const defaultPayload={domain:domain.hostname,domainId:domain.id,providerKey:provider.provider_key,verification:"dns_verified",callbackUrl};
  const template=sslSettings.provision_payload&&typeof sslSettings.provision_payload==="object"&&!Array.isArray(sslSettings.provision_payload)?sslSettings.provision_payload:defaultPayload;
  const replaceTokens=(value:unknown):unknown=>typeof value==="string"?value.replace(/\{\{domain\}\}/g,domain.hostname).replace(/\{\{domainId\}\}/g,domain.id).replace(/\{\{providerKey\}\}/g,provider.provider_key).replace(/\{\{callbackUrl\}\}/g,callbackUrl).replace(/\{\{verification\}\}/g,"dns_verified"):Array.isArray(value)?value.map(replaceTokens):value&&typeof value==="object"?Object.fromEntries(Object.entries(value as Record<string,unknown>).map(([key,item])=>[key,replaceTokens(item)])):value;
  const provision=await fetch(providerUrl(provider.base_url,provider.endpoints.add_domain),{method:provisionMethod,headers:provisionHeaders,body:JSON.stringify(replaceTokens(template)),redirect:"manual",signal:AbortSignal.timeout(20000)});
  if(!provision.ok){const detail=(await provision.text()).slice(0,300);await db.from("release_domains").update({verification_status:"FAILED",ssl_status:"failed",verification_error:"SSL provider rejected domain provisioning: "+detail,updated_at:new Date().toISOString()}).eq("id",domain.id);return json(502,{error:"SSL provisioning provider rejected the domain.",status:"FAILED"});}
  const providerResult=await provision.json().catch(()=>({}));
  const statusPath=typeof sslSettings.response_status_path==="string"?sslSettings.response_status_path:"status";
  const expiryPath=typeof sslSettings.response_expiry_path==="string"?sslSettings.response_expiry_path:"certificateExpiresAt";
  const idPath=typeof sslSettings.response_id_path==="string"?sslSettings.response_id_path:"id";
  const getPath=(object:unknown,path:string):unknown=>path.split(".").reduce((value:unknown,key:string)=>value&&typeof value==="object"?(value as Record<string,unknown>)[key]:undefined,object);
  const activeStatus=typeof sslSettings.active_status==="string"?sslSettings.active_status:"active";
  const responseStatus=getPath(providerResult,statusPath);
  const certificateExpiresAt=getPath(providerResult,expiryPath);
  const providerRequestId=getPath(providerResult,idPath);
  if(responseStatus===activeStatus&&typeof certificateExpiresAt==="string"){
   await db.from("release_domains").update({verification_status:"ACTIVE",status:"active",ssl_status:"active",ssl_certificate_expires_at:certificateExpiresAt,updated_at:new Date().toISOString()}).eq("id",domain.id);
   return json(200,{success:true,verified:true,status:"ACTIVE",providerRequestId:typeof providerRequestId==="string"?providerRequestId:null});
  }
  return json(202,{success:true,verified:true,status:"PROVISIONING_SSL",providerRequestId:typeof providerRequestId==="string"?providerRequestId:null,message:"DNS is verified. Waiting for signed certificate issuance callback."});
 }catch(e){return json(503,{error:"DNS verification service is temporarily unavailable."});}
});