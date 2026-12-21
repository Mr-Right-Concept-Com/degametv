import { useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
export function SubscriptionCancelButton({client,subscriptionId,onCancelled}:{client:SupabaseClient;subscriptionId:string;onCancelled?:()=>void}){
 const [busy,setBusy]=useState(false);const [error,setError]=useState<string|null>(null);const [accessUntil,setAccessUntil]=useState<string|null>(null);
 const cancel=async()=>{
  if(busy||!subscriptionId)return;
  setBusy(true);setError(null);setAccessUntil(null);
  try{
   const {data,error}=await client.functions.invoke("cancel-subscription",{body:{subscriptionId}});
   if(error)throw error;
   const cancellation=data&&typeof data==="object"?(data as {success?:unknown;cancellation?:unknown}).cancellation:null;
   if(data?.success!==true||!cancellation||typeof cancellation!=="object")
    throw new Error("The cancellation result could not be confirmed. Refresh membership status before retrying.");
   const result=cancellation as {subscription_id?:unknown;access_until?:unknown;cancel_at?:unknown};
   if(result.subscription_id!==subscriptionId)
    throw new Error("The returned subscription does not match this account action.");
   const accessUntil=typeof result.access_until==="string"?result.access_until:
    typeof result.cancel_at==="string"?result.cancel_at:null;
   if(accessUntil&&!Number.isFinite(Date.parse(accessUntil)))
    throw new Error("The cancellation date returned by the service is invalid.");
   setAccessUntil(accessUntil);
   onCancelled?.();
  }catch(e){setError(e instanceof Error?e.message:"Subscription cancellation failed.");}
  finally{setBusy(false);}
 };
 return <div><button type="button" disabled={busy} onClick={()=>void cancel()}>{busy?"Scheduling…":"Cancel subscription at period end"}</button>{accessUntil&&<p role="status">Cancellation scheduled. Access remains until {new Date(accessUntil).toLocaleString()}.</p>}{error&&<p role="alert">{error}</p>}</div>;
}