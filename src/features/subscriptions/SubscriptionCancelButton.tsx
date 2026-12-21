import { useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
export function SubscriptionCancelButton({client,subscriptionId,onCancelled}:{client:SupabaseClient;subscriptionId:string;onCancelled?:()=>void}){
 const [busy,setBusy]=useState(false);const [error,setError]=useState<string|null>(null);const [accessUntil,setAccessUntil]=useState<string|null>(null);
 const cancel=async()=>{setBusy(true);setError(null);try{const {data,error}=await client.functions.invoke("cancel-subscription",{body:{subscriptionId}});if(error)throw error;if(data?.error)throw new Error(data.error);setAccessUntil(data.cancellation.access_until??null);onCancelled?.();}catch(e){setError(e instanceof Error?e.message:"Subscription cancellation failed.");}finally{setBusy(false);}};
 return <div><button type="button" disabled={busy} onClick={()=>void cancel()}>{busy?"Scheduling…":"Cancel subscription at period end"}</button>{accessUntil&&<p role="status">Cancellation scheduled. Access remains until {new Date(accessUntil).toLocaleString()}.</p>}{error&&<p role="alert">{error}</p>}</div>;
}