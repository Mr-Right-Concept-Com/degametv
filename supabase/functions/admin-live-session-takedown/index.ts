import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";
import { runDurableTakedown, type TakedownRunners } from "../_shared/live/durable-takedown.ts";
import { createIngestRevocationRunner, type IngestRevocationDatabase } from "../_shared/live/stream-key-revocation.ts";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(status:number,body:Record<string,unknown>)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json","Cache-Control":"no-store"}});
const Body=z.object({sessionId:z.string().uuid(),reason:z.string().trim().min(3).max(2000),idempotencyKey:z.string().trim().min(12).max(180)}).strict();
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return json(405,{error:"Method not allowed."});
 const url=Deno.env.get("SUPABASE_URL"),service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),anon=Deno.env.get("SUPABASE_ANON_KEY"),auth=req.headers.get("Authorization");
 if(!url||!service||!anon||!auth?.startsWith("Bearer "))return json(401,{error:"Authentication required."});
 const caller=createClient(url,anon,{global:{headers:{Authorization:auth}},auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error:authError}=await caller.auth.getUser();if(authError||!user)return json(401,{error:"Invalid session."});
 const parsed=Body.safeParse(await req.json().catch(()=>null));if(!parsed.success)return json(400,{error:"Invalid takedown request.",issues:parsed.error.flatten()});
 const db=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:roles,error:roleError}=await db.from("user_roles").select("role").eq("user_id",user.id).in("role",["super_admin","platform_admin","moderator"]).limit(1);
 if(roleError||!roles?.length)return json(403,{error:"Administrator or moderator permission is required."});
 // The generated Edge Function schema predates this canonical table; query its known SQL contract.
 // eslint-disable-next-line @typescript-eslint/no-explicit-any
 const {data:session,error:sessionError}=await (db as any).from("live_broadcast_sessions").select("id,creator_id").eq("id",parsed.data.sessionId).maybeSingle();
 if(sessionError||!session)return json(404,{error:"Live session not found."});
 const unavailable=async()=>{throw new Error("Native media runtime is not ready; operation remains pending for retry.");};
 const revokeIngest=createIngestRevocationRunner(db as unknown as IngestRevocationDatabase);
 const runners:TakedownRunners={closeRoom:unavailable,revokeIngest,stopRelays:unavailable,revokePlayback:unavailable,realtimeBroadcast:unavailable,auditLog:async({id,sessionId,creatorId,reason})=>{const {error}=await db.from("audit_logs").insert({user_id:user.id,action:"live.emergency_takedown",entity_type:"live_emergency_takedown",entity_id:id,details:{session_id:sessionId,creator_id:creatorId,reason}});if(error)throw new Error("Takedown audit append failed.");}};
 try {const result=await runDurableTakedown(db,{idempotencyKey:parsed.data.idempotencyKey,sessionId:session.id,creatorId:session.creator_id,triggerSource:"session_takedown",reason:parsed.data.reason,runners});return json(result.state==="completed"?200:503,{success:result.state==="completed",...result});}
 catch(error){return json(503,{error:error instanceof Error?error.message:"Durable takedown failed."});}
});
