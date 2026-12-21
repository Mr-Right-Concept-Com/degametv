import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";
const schema=z.discriminatedUnion("action",[
 z.object({action:z.literal("request"),amount:z.number().positive(),currency:z.string().regex(/^[A-Z]{3}$/),bankCountry:z.string().regex(/^[A-Z]{2}$/),bankName:z.string().trim().min(2).max(120),accountNumber:z.string().trim().min(4).max(34),accountName:z.string().trim().min(2).max(160)}).strict(),
 z.object({action:z.enum(["approve","reject","start_processing"]),requestId:z.string().uuid(),adminNote:z.string().max(1000).optional()}).strict(),
 z.object({action:z.literal("complete_payout"),requestId:z.string().uuid(),providerKey:z.string().trim().min(1).max(120),providerReference:z.string().trim().min(1).max(180)}).strict(),
 z.object({action:z.literal("fail_payout"),requestId:z.string().uuid(),failureReason:z.string().trim().min(5).max(1000)}).strict(),
 z.object({action:z.literal("list"),status:z.enum(["pending","approved","rejected","processing","paid","failed"]).optional()}).strict()
]);
const reply=(status:number,body:Record<string,unknown>)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
Deno.serve(async req=>{
 if(req.method!=="POST")return reply(405,{error:"Method not allowed."});
 const url=Deno.env.get("SUPABASE_URL"),anon=Deno.env.get("SUPABASE_ANON_KEY"),service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),authorization=req.headers.get("Authorization");
 if(!url||!anon||!service||!authorization?.startsWith("Bearer "))return reply(401,{error:"Authentication required."});
 const parsed=schema.safeParse(await req.json().catch(()=>null));
 if(!parsed.success)return reply(400,{error:"Invalid withdrawal request."});
 const caller=createClient(url,anon,{global:{headers:{Authorization:authorization}},auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error:authError}=await caller.auth.getUser();
 if(authError||!user)return reply(401,{error:"Your session is invalid."});
 try{
  if(parsed.data.action==="request"){
   const {data,error}=await caller.rpc("request_wallet_withdrawal",{
    p_amount:parsed.data.amount,p_currency:parsed.data.currency,p_bank_country:parsed.data.bankCountry,
    p_bank_name:parsed.data.bankName,p_account_number:parsed.data.accountNumber,p_account_name:parsed.data.accountName
   });
   if(error)return reply(error.code==="42501"?403:error.code==="22023"?409:503,{error:"Withdrawal request could not be created.",code:error.code});
   return reply(201,{success:true,request:data});
  }
  const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:role,error:roleError}=await admin.from("user_roles").select("user_id").eq("user_id",user.id).eq("role","super_admin").maybeSingle();
  if(roleError||!role)return reply(403,{error:"Super administrator access is required."});
  if(parsed.data.action==="list"){
   let query=admin.from("withdrawal_requests").select("id,user_id,amount,currency,bank_country,bank_name,account_name,status,admin_note,created_at,approved_by,approved_at,processing_by,processing_at,payout_reference,payout_provider_key,paid_at,failure_reason").order("created_at",{ascending:false}).limit(100);
   if(parsed.data.status)query=query.eq("status",parsed.data.status);
   const {data,error}=await query;
   if(error)return reply(503,{error:"Withdrawal requests could not be loaded."});
   return reply(200,{success:true,requests:data??[]});
  }
  if(parsed.data.action==="complete_payout"){
   const {data,error}=await admin.rpc("complete_withdrawal_payout",{
    p_request_id:parsed.data.requestId,p_processor_id:user.id,
    p_provider_key:parsed.data.providerKey,p_provider_reference:parsed.data.providerReference
   });
   if(error)return reply(error.code==="42501"?403:error.code==="40001"?409:503,{error:"Payout completion was not recorded.",code:error.code});
   return reply(200,{success:true,request:data});
  }
  if(parsed.data.action==="fail_payout"){
   const {data,error}=await admin.rpc("fail_withdrawal_payout",{
    p_request_id:parsed.data.requestId,p_processor_id:user.id,p_failure_reason:parsed.data.failureReason
   });
   if(error)return reply(error.code==="42501"?403:error.code==="40001"?409:503,{error:"Payout failure was not recorded.",code:error.code});
   return reply(200,{success:true,request:data});
  }
  const {data,error}=await admin.rpc("transition_withdrawal_request",{
   p_request_id:parsed.data.requestId,p_transition:parsed.data.action,p_actor_id:user.id,
   p_admin_note:parsed.data.adminNote??null
  });
  if(error)return reply(error.code==="42501"?403:error.code==="P0002"?404:error.code==="40001"?409:503,{error:"Withdrawal transition was not completed.",code:error.code});
  return reply(200,{success:true,request:data});
 }catch(error){console.error("manage-withdrawal-request",error);return reply(503,{error:"Withdrawal operation failed safely."});}
});