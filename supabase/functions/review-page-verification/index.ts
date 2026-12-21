import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";
const schema=z.object({requestId:z.string().uuid(),decision:z.enum(["approved","rejected"]),note:z.string().trim().max(2000).optional()}).strict();
const reply=(status:number,body:Record<string,unknown>)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
Deno.serve(async req=>{
 if(req.method!=="POST")return reply(405,{error:"Method not allowed."});
 const url=Deno.env.get("SUPABASE_URL"),anon=Deno.env.get("SUPABASE_ANON_KEY"),service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),authorization=req.headers.get("Authorization");
 if(!url||!anon||!service||!authorization?.startsWith("Bearer "))return reply(401,{error:"Authentication required."});
 const parsed=schema.safeParse(await req.json().catch(()=>null));if(!parsed.success)return reply(400,{error:"Invalid verification review request."});
 const caller=createClient(url,anon,{global:{headers:{Authorization:authorization}},auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error:authError}=await caller.auth.getUser();if(authError||!user)return reply(401,{error:"Your session is invalid."});
 const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:role,error:roleError}=await admin.from("user_roles").select("user_id").eq("user_id",user.id).eq("role","super_admin").maybeSingle();
 if(roleError||!role)return reply(403,{error:"Super administrator access is required."});
 const {data,error}=await admin.rpc("review_page_verification_request",{p_request_id:parsed.data.requestId,p_reviewer_id:user.id,p_decision:parsed.data.decision,p_note:parsed.data.note??null});
 if(error)return reply(error.code==="42501"?403:error.code==="P0002"?404:error.code==="40001"?409:503,{error:"Page verification review was not completed.",code:error.code});
 return reply(200,{success:true,review:data});
});