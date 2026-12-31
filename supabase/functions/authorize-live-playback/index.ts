import { allowsTestPaymentProviders, providerMatchesRuntimeMode } from "../_shared/payment-provider-mode.js";
import {serve} from "https://deno.land/std@0.168.0/http/server.ts";
import { createServiceClient, createUserClient, type TypedSupabaseClient } from "../_shared/supabase.ts";
import { isJsonObject } from "../_shared/json.ts";
import { resolveCentralVaultSecret } from "../_shared/central-vault.ts";
import {z} from "npm:zod@3.25.76";
const allowTestPaymentProviders = allowsTestPaymentProviders({
  runtimeEnvironment: Deno.env.get("DEGAME_RUNTIME_ENVIRONMENT"),
  allowTestProviders: Deno.env.get("DEGAME_ALLOW_TEST_PAYMENT_PROVIDERS"),
  runtimeUrl: Deno.env.get("SUPABASE_URL"),
  canonicalRuntimeUrl: Deno.env.get("DEGAME_CANONICAL_RUNTIME_URL"),
});

const schema=z.object({streamId:z.string().uuid(),mode:z.enum(["live","replay"])}).strict();
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization,apikey,x-client-info,content-type","Access-Control-Allow-Methods":"POST,OPTIONS"};
const json=(status:number,body:Record<string,unknown>)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
const featureEnabled=async(db:TypedSupabaseClient,key:string,subject:string):Promise<boolean>=>{const {data:flag,error}=await db.from("platform_feature_controls").select("enabled,rollout_percentage,release_state").eq("feature_key",key).maybeSingle();if(error)return false;if(!flag)return true;if(!flag.enabled||["draft","paused","rolled_back"].includes(flag.release_state))return false;if(flag.release_state==="released")return flag.rollout_percentage===100;const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(subject+":"+key));return new DataView(digest).getUint32(0,false)%100<flag.rollout_percentage;};
const sha256=async(value:string)=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value))),b=>b.toString(16).padStart(2,"0")).join("");
if(import.meta.main)serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return json(405,{error:"Method not allowed"});
 const url=Deno.env.get("SUPABASE_URL"),anon=Deno.env.get("SUPABASE_ANON_KEY"),service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),auth=req.headers.get("Authorization")||"";
 if(!url||!anon||!service||!auth.startsWith("Bearer "))return json(401,{error:"Authentication required"});
 const input=schema.safeParse(await req.json().catch(()=>null));if(!input.success)return json(400,{error:"Invalid playback request"});
 const userClient=createUserClient(url,anon,auth);
 const {data:{user},error:userError}=await userClient.auth.getUser();if(userError||!user)return json(401,{error:"Authentication required"});
 const db=createServiceClient(url,service);
 const playbackFeature=input.data.mode==="live"?"cinema.live_playback":"cinema.replay";
 if(!await featureEnabled(db,playbackFeature,user.id))return json(403,{error:"Playback is paused for this release cohort."});
 try{
  const {data:stream,error:streamError}=await db.from("live_streams").select("id,tenant_id,creator_id,status,playback_url,metadata").eq("id",input.data.streamId).maybeSingle();
  if(streamError||!stream)return json(404,{error:"Stream not found"});
  const streamMetadata=isJsonObject(stream.metadata)?stream.metadata:{};
  const screeningId=typeof streamMetadata.screening_id==="string"?streamMetadata.screening_id:null;
  if(!screeningId)return json(409,{error:"This stream is not linked to a canonical screening"});
  const {data:screening,error:screeningError}=await db.from("screenings").select("id,status,lifecycle,event_visibility,invite_only,live_recording_status,live_replay_ready_at,replay_access_model").eq("id",screeningId).eq("tenant_id",stream.tenant_id).maybeSingle();
  if(screeningError||!screening)return json(404,{error:"Screening not found"});
  if(screening.status!=="published"||screening.lifecycle==="cancelled"||screening.lifecycle==="archived")return json(410,{error:"This event has been cancelled or is no longer available"});
  if(screening.event_visibility==="private"||screening.invite_only===true){
   const {data:invite,error:inviteError}=await db.from("event_access_invites").select("id").eq("screening_id",screening.id).eq("invited_user_id",user.id).eq("status","accepted").or("expires_at.is.null,expires_at.gt."+new Date().toISOString()).maybeSingle();
   if(inviteError||!invite)return json(403,{error:"Your private event invitation is no longer active"});
  }
  if(input.data.mode==="live"&&stream.status!=="live")return json(409,{error:"This stream is not live"});
  if(input.data.mode==="replay"&&(screening.live_recording_status!=="ready"||!screening.live_replay_ready_at))return json(409,{error:"Replay is not ready"});
  const {data:tickets,error:ticketError}=await db.from("tickets").select("id,ticket_type,valid_from,valid_until,revoked_at,stream_count,metadata").eq("stream_id",stream.id).eq("user_id",user.id).is("revoked_at",null).lte("valid_from",new Date().toISOString()).gt("valid_until",new Date().toISOString()).order("created_at",{ascending:false});
  if(ticketError)return json(503,{error:"Ticket entitlement could not be checked"});
  const entitlement=tickets?.find(ticket=>{
   const kind=String(ticket.ticket_type||"");
   const correct=input.data.mode==="live"?["live","combo","premiere"].includes(kind):(["replay","combo","vod"].includes(kind)||(screening.replay_access_model==="INCLUDED_WITH_TICKET"&&kind==="live"));
   return correct&&new Date(ticket.valid_until).getTime()>Date.now();
  });
  if(!entitlement)return json(403,{error:"A valid paid ticket for this event is required"});
  const ticketMetadata:unknown=entitlement.metadata;
  const paymentReference=typeof ticketMetadata==="object"&&ticketMetadata!==null&&!Array.isArray(ticketMetadata)&&
   "payment_reference" in ticketMetadata&&typeof ticketMetadata.payment_reference==="string"?ticketMetadata.payment_reference:null;
  if(paymentReference){
   const {data:paymentOrder,error:paymentOrderError}=await db.from("live_payment_orders").select("status").eq("provider_reference",paymentReference).maybeSingle();
   if(paymentOrderError)return json(503,{error:"Ticket payment status could not be verified"});
   if(paymentOrder?.status==="refunded")return json(403,{error:"This live ticket has been refunded"});
  }
  const providerKey=typeof streamMetadata.provider==="string"?streamMetadata.provider:"";
  if(!providerKey)return json(503,{error:"This stream has no pinned delivery provider"});
  const providerMode=streamMetadata.provider_mode;
  if(providerMode!=="live"&&providerMode!=="test")return json(503,{error:"The stream has no valid payment-provider mode."});
  if(providerMode==="test"&&!allowTestPaymentProviders)return json(403,{error:"Test-mode playback is restricted to isolated test environments."});
  const [{data:binding,error:bindingError},credential]=await Promise.all([
   db.from("service_provider_bindings").select("provider_key,base_url,endpoints,settings").eq("capability","live_streaming").eq("provider_key",providerKey).maybeSingle(),
   resolveCentralVaultSecret({apiUrl:Deno.env.get("DEGAME_API_URL"),assertionKey:Deno.env.get("DEGAME_VAULT_RESOLVE_HMAC_KEY")??Deno.env.get("DEGAME_VAULT_SERVICE_TOKEN"),capability:"live_streaming",providerKey,secretKind:providerMode}).catch(()=>null)
  ]);
  if(bindingError||!binding||!credential)return json(503,{error:"The stream's pinned provider credentials are unavailable in DeGame Central Vault"});
  const bindingEndpoints=isJsonObject(binding.endpoints)?binding.endpoints:{};
  const bindingSettings=isJsonObject(binding.settings)?binding.settings:{};
  const baseUrl=binding.base_url;
  if(!baseUrl)return json(503,{error:"The stream delivery provider has no configured base URL"});
  const path=bindingEndpoints.playback_authorize;
  if(typeof path!=="string"||!path.startsWith("/")||path.startsWith("//"))return json(503,{error:"Playback authorization adapter is incomplete"});
  const endpoint=new URL(path,baseUrl);if(endpoint.origin!==new URL(baseUrl).origin)return json(503,{error:"Invalid playback endpoint"});
  const header=typeof bindingSettings.credential_header==="string"?bindingSettings.credential_header:"Authorization";
  const prefix=typeof bindingSettings.credential_prefix==="string"?bindingSettings.credential_prefix:"Bearer ";
  const rawSession=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,"0")).join("");
  const tokenHash=await sha256(rawSession);
  const response=await fetch(endpoint,{method:"POST",headers:{[header]:prefix+credential,"Content-Type":"application/json"},body:JSON.stringify({entitlement:{ticket_id:entitlement.id,screening_id:screening.id,stream_id:stream.id,user_id:user.id,mode:providerMode,valid_until:entitlement.valid_until},asset:{provider_reference:streamMetadata.provider_reference,recording_asset_id:streamMetadata.recording_asset_id??null,playback_url:stream.playback_url},session:{token_hash:tokenHash,issued_at:new Date().toISOString()},request:{country:req.headers.get("cf-ipcountry")||null}}),signal:AbortSignal.timeout(12000)});
  const grant=await response.json().catch(()=>null);
  if(!response.ok||grant?.authorized!==true||typeof grant.playback_url!=="string"||typeof grant.expires_at!=="string")return json(503,{error:"Provider refused playback authorization"});
  const playback=new URL(grant.playback_url),grantExpiry=new Date(grant.expires_at);
  const origins=Array.isArray(bindingSettings.allowed_playback_origins)?bindingSettings.allowed_playback_origins:[];
  if(playback.protocol!=="https:"||!origins.includes(playback.origin)||!Number.isFinite(grantExpiry.getTime())||grantExpiry.getTime()<=Date.now()||grantExpiry.getTime()>Date.now()+3600000)return json(502,{error:"Provider returned an invalid playback grant"});
  const {data:sessions,error:sessionError}=await userClient.rpc("authorize_screening_ticket_playback",{p_screening_id:screening.id,p_session_token_hash:tokenHash,p_country_code:req.headers.get("cf-ipcountry")??undefined,p_mode:input.data.mode});
  if(sessionError||!Array.isArray(sessions)||!sessions[0])return json(403,{error:sessionError?.message||"Ticket access or playback limits prevented this session"});
  const session=sessions[0];
  if(grantExpiry.getTime()>new Date(session.session_expires_at).getTime())return json(502,{error:"Provider grant exceeds the authorized ticket session window"});
  return json(200,{success:true,playbackUrl:playback.toString(),expiresAt:grantExpiry.toISOString(),sessionToken:rawSession});
 }catch{return json(502,{error:"Playback authorization failed"});}
});
