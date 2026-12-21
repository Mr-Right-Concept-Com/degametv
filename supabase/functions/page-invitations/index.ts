import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";
const schema=z.discriminatedUnion("action",[
 z.object({action:z.literal("create"),pageId:z.string().uuid(),inviteeUserId:z.string().uuid(),role:z.enum(["admin","editor","moderator","analyst","finance"])}).strict(),
 z.object({action:z.literal("accept"),invitationId:z.string().uuid()}).strict(),
 z.object({action:z.literal("revoke"),invitationId:z.string().uuid()}).strict(),
 z.object({action:z.literal("team"),pageId:z.string().uuid()}).strict(),
 z.object({action:z.literal("mine")}).strict()
]);
const reply=(status:number,body:Record<string,unknown>)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
Deno.serve(async req=>{
 if(req.method!=="POST")return reply(405,{error:"Method not allowed."});
 const url=Deno.env.get("SUPABASE_URL"),anon=Deno.env.get("SUPABASE_ANON_KEY"),authorization=req.headers.get("Authorization");
 if(!url||!anon||!authorization?.startsWith("Bearer "))return reply(401,{error:"Authentication required."});
 const parsed=schema.safeParse(await req.json().catch(()=>null));if(!parsed.success)return reply(400,{error:"Invalid Page team request."});
 const caller=createClient(url,anon,{global:{headers:{Authorization:authorization}},auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error:authError}=await caller.auth.getUser();if(authError||!user)return reply(401,{error:"Your session is invalid."});
 const input=parsed.data;
 const rpc=input.action==="create"?["create_page_invitation",{p_page_id:input.pageId,p_invitee_user_id:input.inviteeUserId,p_role:input.role}]
  :input.action==="accept"?["accept_page_invitation",{p_invitation_id:input.invitationId}]
  :input.action==="revoke"?["revoke_page_invitation",{p_invitation_id:input.invitationId}]
  :input.action==="team"?["list_page_team",{p_page_id:input.pageId}]
  :["list_my_page_invitations",{}];
 const {data,error}=await caller.rpc(rpc[0] as string,rpc[1] as Record<string,unknown>);
 if(error){
  const status=error.code==="42501"?403:error.code==="P0002"?404:error.code==="23505"||error.code==="40001"?409:error.code==="22023"?400:503;
  return reply(status,{error:"Page team operation could not be completed.",code:error.code});
 }
 return reply(input.action==="create"?201:200,{success:true,result:data});
});