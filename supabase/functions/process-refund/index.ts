import { allowsTestPaymentProviders, providerMatchesRuntimeMode } from "../_shared/payment-provider-mode.js";
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";
import { buildPaymentRefundRequest, parsePaymentRefundResponse } from "../_shared/payment-refund-adapter.ts";
const allowTestPaymentProviders = allowsTestPaymentProviders({
  runtimeEnvironment: Deno.env.get("DEGAME_RUNTIME_ENVIRONMENT") ?? null,
  allowTestProviders: Deno.env.get("DEGAME_ALLOW_TEST_PAYMENT_PROVIDERS") ?? null,
  runtimeUrl: Deno.env.get("SUPABASE_URL") ?? null,
  canonicalRuntimeUrl: Deno.env.get("DEGAME_CANONICAL_RUNTIME_URL") ?? null,
});

const Body=z.object({ticketId:z.string().uuid().optional(),contributionId:z.string().uuid().optional(),reason:z.string().trim().min(3).max(500),requestedBy:z.string().uuid().optional()}).strict().refine(v=>Boolean(v.ticketId)!==Boolean(v.contributionId));
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json","Cache-Control":"no-store"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:cors});
type ScreeningTicket={id:string;screening_id:string;payment_status:string;refunded_at:string|null;price:number;currency:string};
type LiveTicket={id:string;revoked_at:string|null;price:number;currency:string;metadata:Record<string,unknown>|null};
type Contribution={id:string;amount_minor:number;amount_major:number|null;currency:string;status:string;provider_key:string;provider_reference:string;provider_transaction_id:string|null;provider_mode:string;contribution_type:string};
type PaymentOrder={provider:string;provider_mode:string;provider_reference:string;provider_transaction_id:string|null;amount_minor:number;amount_major?:number|null;currency:string;status:string};
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return json({error:"Method not allowed."},405);
 const url=Deno.env.get("SUPABASE_URL") ?? null,anon=Deno.env.get("SUPABASE_ANON_KEY"),service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),authorization=req.headers.get("Authorization");
 if(!url||!anon||!service||!authorization?.startsWith("Bearer "))return json({error:"Authentication required."},401);
 const parsed=Body.safeParse(await req.json().catch(()=>null));
 if(!parsed.success)return json({error:"A ticket id and refund reason are required."},400);
 const internal=authorization==="Bearer "+service;
 const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
 let actorId:string;
 if(internal){
  if(!parsed.data.requestedBy)return json({error:"Internal refund actor is required."},400);
  actorId=parsed.data.requestedBy;
 }else{
  const caller=createClient(url,anon,{global:{headers:{Authorization:authorization}},auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user},error:authError}=await caller.auth.getUser();
  if(authError||!user)return json({error:"Your session has expired."},401);
  const {data:adminRole,error:roleError}=await admin.from("user_roles").select("user_id").eq("user_id",user.id).eq("role","super_admin").maybeSingle();
  if(roleError||!adminRole)return json({error:"Super administrator access is required."},403);
  actorId=user.id;
 }
 try{
  let ticket:ScreeningTicket|null=null,liveTicket:LiveTicket|null=null,contribution:Contribution|null=null,order:PaymentOrder|null=null,liveOrder=false,contributionOrder=false;
  if(parsed.data.contributionId){
   const found=await admin.from("event_contributions").select("id,amount_minor,amount_major,currency,status,provider_key,provider_reference,provider_transaction_id,provider_mode,contribution_type").eq("id",parsed.data.contributionId).maybeSingle();
   contribution=found.data as Contribution|null;contributionOrder=true;
   if(found.error||!contribution)return json({error:"Contribution not found."},404);
   order={provider:contribution.provider_key,provider_mode:contribution.provider_mode,provider_reference:contribution.provider_reference,provider_transaction_id:contribution.provider_transaction_id,amount_minor:contribution.amount_minor,amount_major:contribution.amount_major,currency:contribution.currency,status:contribution.status};
  }
  const screeningTicket=contributionOrder?{data:null}:await admin.from("screening_tickets").select("id,screening_id,payment_status,refunded_at,price,currency").eq("id",parsed.data.ticketId).maybeSingle();
  if(contributionOrder){
   if(!contribution||contribution.status!=="paid")return json({error:"Only paid contributions can be refunded."},409);
  }else if(screeningTicket.data){
   ticket=screeningTicket.data as ScreeningTicket;
   if(ticket.refunded_at||ticket.payment_status==="refunded")return json({error:"This ticket has already been refunded."},409);
   if(ticket.payment_status!=="completed")return json({error:"Only completed ticket payments can be refunded."},409);
   const found=await admin.from("guest_payment_orders").select("id,provider,provider_mode,provider_reference,provider_transaction_id,amount_minor,currency,status").eq("ticket_id",ticket.id).maybeSingle();
   order=found.data as PaymentOrder|null;
   if(found.error||!order)return json({error:"The original payment order could not be found."},404);
  }else{
   const foundTicket=await admin.from("tickets").select("id,revoked_at,price,currency,metadata").eq("id",parsed.data.ticketId).maybeSingle();
   liveTicket=foundTicket.data as LiveTicket|null;
   if(!liveTicket)return json({error:"Ticket not found."},404);
   if(liveTicket.revoked_at)return json({error:"This live ticket has already been refunded or revoked."},409);
   const reference=liveTicket.metadata?.payment_reference;
   if(typeof reference!=="string")return json({error:"The original live payment reference is missing."},404);
   const foundOrder=await admin.from("live_payment_orders").select("id,provider,provider_mode,provider_reference,provider_transaction_id,amount_minor,amount_major,currency,status").eq("provider_reference",reference).maybeSingle();
   order=foundOrder.data as PaymentOrder|null;liveOrder=true;
   if(foundOrder.error||!order)return json({error:"The original live payment order could not be found."},404);
  }
  if(!order)return json({error:"The original payment order could not be found."},404);
  if(order.status!=="paid")return json({error:"Only settled payments can be refunded."},409);
  if(contributionOrder&&contribution?.provider_mode==="wallet"){
   const {data:walletRefund,error:walletRefundError}=await admin.rpc("refund_personal_wallet_contribution",{p_contribution_id:contribution.id});
   if(walletRefundError)return json({error:"Personal Wallet refund could not be completed. No provider refund was initiated."},409);
   return json({success:true,personalWalletRefund:walletRefund,providerRefundRequired:false});
  }
  if(!contributionOrder&&order.provider_mode==="wallet"){
   const walletTicketId=ticket?.id??liveTicket?.id;
   if(!walletTicketId)return json({error:"The Personal Wallet ticket identity is missing."},409);
   const {data:walletRefund,error:walletRefundError}=await admin.rpc("refund_personal_wallet_ticket",{
    p_ticket_id:walletTicketId,p_reason:parsed.data.reason,
   });
   if(walletRefundError)return json({error:"Personal Wallet ticket refund could not be completed. No external refund was initiated."},409);
   return json({success:true,personalWalletRefund:walletRefund,providerRefundRequired:false});
  }
  if(order.provider_mode==="test"&&!allowTestPaymentProviders)return json({error:"Test-mode refunds are restricted to isolated test environments."},403);
  if(order.provider_mode!=="live"&&order.provider_mode!=="test")return json({error:"The original payment provider mode is invalid."},409);
  const bindingResult=await admin.from("service_provider_bindings").select("base_url,endpoints,settings,is_live").eq("capability","payments").eq("provider_key",order.provider).maybeSingle();
  const {data:secretRows,error:secretError}=await admin.rpc("get_service_provider_admin_secret",{p_capability:"payments",p_provider_key:order.provider});
  const secret=Array.isArray(secretRows)?secretRows[0]:null;
  const credential=order.provider_mode==="live"?secret?.live_credential:secret?.test_credential;
  const binding=bindingResult.data;
  const refundPath=binding?.endpoints?.refund;
  if(bindingResult.error||secretError||!binding?.base_url||!credential||typeof refundPath!=="string"||!refundPath.startsWith("/")||refundPath.startsWith("//"))return json({error:"The original provider has no retained refund adapter or Vault credential. No ticket access was changed."},503);
  if(!providerMatchesRuntimeMode(binding.is_live,order.provider_mode==="test"&&allowTestPaymentProviders))return json({error:"The original payment order mode does not match the configured provider binding. No refund was sent and ticket access was not changed."},409);

  const {data:existing}=await admin.from("payment_refunds").select("id,status,provider_refund_id").eq("payment_reference",order.provider_reference).in("status",["pending","provider_confirmed","succeeded"]).maybeSingle();
  if(existing?.status==="succeeded")return json({success:true,alreadyRefunded:true,refundId:existing.id});
  if(existing?.status==="provider_confirmed"){
   const {data:finalized,error:finalizeError}=await admin.rpc("complete_payment_refund",{p_refund_id:existing.id,p_provider_refund_id:existing.provider_refund_id});
   if(finalizeError)return json({error:"Provider confirmed the refund; local reconciliation will retry.",refundId:existing.id},503);
   return json({success:true,refund:finalized});
  }
  let refundId:string;
  if(existing?.status==="pending")refundId=existing.id;
  else{
   const {data:refund,error:refundError}=await admin.from("payment_refunds").insert({
    ticket_id:ticket?.id??null,live_ticket_id:liveTicket?.id??null,contribution_id:contribution?.id??null,payment_reference:order.provider_reference,
    provider:order.provider,provider_mode:order.provider_mode,amount_minor:order.amount_minor,currency:order.currency,
    reason:parsed.data.reason,requested_by:actorId,status:"pending",
   }).select("id").single();
   if(refundError||!refund)return json({error:"The refund request could not be recorded."},409);
   refundId = refund.id;
  }

  const transactionId=order.provider_transaction_id||order.provider_reference;
  const amountMajor=contributionOrder?Number(contribution?.amount_major??(Number(order.amount_minor)/100)):liveOrder?Number(order.amount_major??(Number(order.amount_minor)/100)):Number(ticket?.price??liveTicket?.price??(Number(order.amount_minor)/100));
  const providerSettings=binding.settings&&typeof binding.settings==="object"&&!Array.isArray(binding.settings)
   ? binding.settings as Record<string,unknown>
   : {};
  let refundRequest:ReturnType<typeof buildPaymentRefundRequest>;
  try {
   refundRequest=buildPaymentRefundRequest({
    providerKey:order.provider,
    settings:providerSettings,
    baseUrl:binding.base_url,
    endpoint:refundPath,
    credential,
    reference:order.provider_reference,
    transactionId,
    amountMinor:order.amount_minor,
    amountMajor,
    currency:order.currency,
    reason:parsed.data.reason,
    refundId,
    ticketId:parsed.data.ticketId,
    contributionId:parsed.data.contributionId,
   });
  } catch {
   await admin.from("payment_refunds").update({status:"failed",error_code:"refund_adapter_unavailable"}).eq("id",refundId);
   return json({error:"The original payment adapter cannot process this refund. Ticket access was not changed."},503);
  }
  const response=await fetch(refundRequest.url,{
   method:"POST",
   headers:refundRequest.headers,
   body:refundRequest.body,
   signal:AbortSignal.timeout(20000),
  }).catch(()=>null);
  if(!response){await admin.from("payment_refunds").update({error_code:"provider_outcome_unknown"}).eq("id",refundId);return json({error:"Refund provider timed out. The request remains safely pending with the same idempotency key; retry reconciliation before issuing another refund."},202);}
  const payload=await response.json().catch(()=>null);
  if(!response.ok||!payload){
   await admin.from("payment_refunds").update({status:"failed",error_code:"provider_http_"+response.status}).eq("id",refundId);
   return json({error:"Refund provider rejected the request. Ticket access was not changed."},502);
  }
  const normalized=parsePaymentRefundResponse(refundRequest.adapter,response.ok,payload);
  const {succeeded,pending,providerRefundId}=normalized;
  if(pending){
   await admin.from("payment_refunds").update({provider_refund_id:providerRefundId}).eq("id",refundId);
   return json({success:false,pending:true,refundId:refundId,message:"Provider accepted the refund for processing. Ticket access remains active until the refund is confirmed."},202);
  }
  if(!succeeded){
   await admin.from("payment_refunds").update({status:"failed",provider_refund_id:providerRefundId,error_code:"provider_refund_not_confirmed"}).eq("id",refundId);
   return json({error:"Provider did not confirm the refund. Ticket access was not changed."},502);
  }
  await admin.from("payment_refunds").update({status:"provider_confirmed",provider_refund_id:providerRefundId}).eq("id",refundId);
  const {data:completed,error:completeError}=await admin.rpc("complete_payment_refund",{p_refund_id:refundId,p_provider_refund_id:providerRefundId});
  if(completeError)return json({error:"Provider confirmed the refund, but local ticket and ledger reconciliation is pending. Retry this refund reference.",refundId:refundId},503);
  return json({success:true,refund:completed});
 }catch(error:unknown){console.error("process-refund",error);return json({error:"Refund processing failed safely. Ticket access was not changed."},500);}
});
