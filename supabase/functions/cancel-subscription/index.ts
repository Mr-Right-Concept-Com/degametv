import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";
const schema=z.object({subscriptionId:z.string().uuid()}).strict();
const reply=(status:number,body:Record<string,unknown>)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
Deno.serve(async req=>{
 if(req.method!=="POST")return reply(405,{error:"Method not allowed."});
 const url=Deno.env.get("SUPABASE_URL"),anon=Deno.env.get("SUPABASE_ANON_KEY"),authorization=req.headers.get("Authorization");
 if(!url||!anon||!authorization?.startsWith("Bearer "))return reply(401,{error:"Authentication required."});
 const parsed=schema.safeParse(await req.json().catch(()=>null));if(!parsed.success)return reply(400,{error:"Invalid subscription request."});
 const caller=createClient(url,anon,{global:{headers:{Authorization:authorization}},auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error:authError}=await caller.auth.getUser();if(authError||!user)return reply(401,{error:"Your session is invalid."});
 const {data,error}=await caller.rpc("cancel_my_subscription",{p_subscription_id:parsed.data.subscriptionId});
 if(error)return reply(error.code==="42501"?403:error.code==="P0002"?404:error.code==="22023"?409:503,{error:"Subscription cancellation could not be scheduled.",code:error.code});
 return reply(200,{success:true,cancellation:data});
});