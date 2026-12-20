import { createClient } from "https://esm.sh/@supabase/supabase-js@2.87.1";
import { z } from "npm:zod@3.25.76";

const corsHeaders={
  "Access-Control-Allow-Origin":"*",
  "Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods":"POST,OPTIONS",
  "Content-Type":"application/json",
};
const json=(status:number,body:Record<string,unknown>)=>new Response(JSON.stringify(body),{status,headers:corsHeaders});
const RequestSchema=z.object({
  action:z.enum(["register","revoke"]),
  deviceId:z.string().uuid(),
  platform:z.enum(["ios","android"]).optional(),
  token:z.string().min(20).max(4096).optional(),
}).strict();
const sha256=async(value:string)=>Array.from(
  new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value))),
  b=>b.toString(16).padStart(2,"0")
).join("");

Deno.serve(async(req:Request)=>{
  if(req.method==="OPTIONS")return new Response("ok",{headers:corsHeaders});
  if(req.method!=="POST")return json(405,{error:"Method not allowed."});
  const url=Deno.env.get("SUPABASE_URL");
  const anon=Deno.env.get("SUPABASE_ANON_KEY");
  const service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if(!url||!anon||!service)return json(503,{error:"Push device registration is unavailable."});
  const authorization=req.headers.get("Authorization");
  if(!authorization?.startsWith("Bearer "))return json(401,{error:"Authentication required."});
  const parsed=RequestSchema.safeParse(await req.json().catch(()=>null));
  if(!parsed.success)return json(400,{error:"Invalid push device request.",details:parsed.error.flatten()});
  const p=parsed.data;
  const caller=createClient(url,anon,{global:{headers:{Authorization:authorization}},auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user},error:authError}=await caller.auth.getUser();
  if(authError||!user)return json(401,{error:"A valid signed-in session is required."});
  const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const now=new Date().toISOString();

  if(p.action==="revoke"){
    const {error}=await admin.from("user_push_devices").update({
      enabled:false,revoked_at:now,updated_at:now
    }).eq("user_id",user.id).eq("device_id",p.deviceId);
    if(error)return json(503,{error:"Push device revocation could not be saved."});
    return json(200,{success:true,revoked:true});
  }

  if(!p.platform||!p.token)return json(400,{error:"A native platform and device push token are required."});
  const tokenHash=await sha256(p.token);
  const {data:existing,error:lookupError}=await admin.from("user_push_devices")
    .select("id,user_id,device_id").eq("token_hash",tokenHash).eq("enabled",true).is("revoked_at",null).maybeSingle();
  if(lookupError)return json(503,{error:"Push device ownership could not be verified."});
  if(existing&&(existing.user_id!==user.id||existing.device_id!==p.deviceId))
    return json(409,{error:"This push token is already registered to another account or device."});

  const {error:saveError}=await admin.from("user_push_devices").upsert({
    user_id:user.id,device_id:p.deviceId,platform:p.platform,token:p.token,token_hash:tokenHash,
    enabled:true,last_seen_at:now,updated_at:now,revoked_at:null
  },{onConflict:"user_id,device_id"});
  if(saveError)return json(503,{error:"Push device registration could not be saved."});
  return json(200,{success:true,registered:true,deviceId:p.deviceId});
});
