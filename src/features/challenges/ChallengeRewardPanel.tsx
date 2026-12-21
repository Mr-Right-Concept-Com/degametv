import { useState } from "react";
import type { FormEvent } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
type RewardType="wallet_credit"|"loyalty_points"|"physical"|"digital"|"recognition";
type Reward={id:string;entry_id:string;reward_type:RewardType;amount_minor:number|null;currency:string|null;points:number|null;description:string;status:string;fulfilled_at:string|null};
export function ChallengeRewardPanel({client,challengeId,entries,rewards,onChanged}:{client:SupabaseClient;challengeId:string;entries:Array<{id:string;label:string}>;rewards:Reward[];onChanged:()=>void}){
 const [entryId,setEntryId]=useState(entries[0]?.id??"");
 const [type,setType]=useState<RewardType>("wallet_credit");
 const [amount,setAmount]=useState("");
 const [currency,setCurrency]=useState("");
 const [points,setPoints]=useState("");
 const [description,setDescription]=useState("");
 const [reference,setReference]=useState("");
 const [note,setNote]=useState("");
 const [disposition,setDisposition]=useState<"return_confirmed"|"delivery_cancelled"|"digital_access_revoked">("return_confirmed");
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState<string|null>(null);
 const [message,setMessage]=useState<string|null>(null);
 const invoke=async(body:Record<string,unknown>)=>{
  setBusy(true);setError(null);setMessage(null);
  try{const {data,error}=await client.functions.invoke("challenge-lifecycle",{body:{challengeId,...body}});if(error)throw error;if(data?.error)throw new Error(data.error);setMessage("Reward operation completed.");onChanged();}
  catch(e){setError(e instanceof Error?e.message:"Reward operation failed. Retry after checking the challenge state.");}
  finally{setBusy(false);}
 };
 const create=(e:FormEvent)=>{e.preventDefault();const body:Record<string,unknown>={action:"create_reward",entryId,rewardType:type,description};
  if(type==="wallet_credit"){body.amountMinor=Number(amount);body.currency=currency.toUpperCase();}
  if(type==="loyalty_points")body.points=Number(points);
  void invoke(body);
 };
 const fulfill=(reward:Reward)=>invoke({action:"fulfill_reward",rewardId:reward.id,fulfillmentReference:reference||undefined,fulfillmentNote:note||undefined});
 const reverse=(reward:Reward)=>invoke({action:"reverse_reward",rewardId:reward.id,reason:note,disposition,operationalReference:reference});
 return <section aria-labelledby="challenge-rewards-title">
  <h2 id="challenge-rewards-title">Rewards and fulfillment</h2>
  <form onSubmit={create}>
   <label>Winning entry <select value={entryId} onChange={e=>setEntryId(e.target.value)} required>{entries.map(entry=><option key={entry.id} value={entry.id}>{entry.label}</option>)}</select></label>
   <label>Reward type <select value={type} onChange={e=>setType(e.target.value as RewardType)}>{(["wallet_credit","loyalty_points","physical","digital","recognition"] as const).map(v=><option key={v} value={v}>{v.replace("_"," ")}</option>)}</select></label>
   {type==="wallet_credit"&&<><label>Amount in minor units <input type="number" min="1" step="1" value={amount} onChange={e=>setAmount(e.target.value)} required /></label><label>Currency <input value={currency} maxLength={3} onChange={e=>setCurrency(e.target.value.toUpperCase())} required /></label></>}
   {type==="loyalty_points"&&<label>Points <input type="number" min="1" step="1" value={points} onChange={e=>setPoints(e.target.value)} required /></label>}
   <label>Description <textarea value={description} onChange={e=>setDescription(e.target.value)} maxLength={2000}/></label>
   <button disabled={busy||!entryId}>Create reward</button>
  </form>
  <label>Fulfillment reference <input value={reference} onChange={e=>setReference(e.target.value)} maxLength={240}/></label>
  <label>Fulfillment note / reversal reason <textarea value={note} onChange={e=>setNote(e.target.value)} maxLength={2000}/></label>
  <label>Operational disposition <select value={disposition} onChange={e=>setDisposition(e.target.value as typeof disposition)}><option value="return_confirmed">Physical return confirmed</option><option value="delivery_cancelled">Delivery cancelled</option><option value="digital_access_revoked">Digital access revoked</option></select></label>
  {error&&<p role="alert">{error}</p>}{message&&<p role="status">{message}</p>}
  <ul>{rewards.map(reward=><li key={reward.id}>
   <strong>{reward.reward_type}</strong> — {reward.description} — {reward.status}
   {reward.status!=="fulfilled"&&reward.status!=="reversed"&&<button type="button" disabled={busy} onClick={()=>void fulfill(reward)}>Fulfill</button>}
   {(reward.reward_type==="wallet_credit"||reward.reward_type==="loyalty_points")&&reward.status==="fulfilled"&&<button type="button" disabled={busy||note.trim().length<10} onClick={()=>void reverse(reward)}>Reverse ledger reward</button>}
   {(reward.reward_type==="physical"||reward.reward_type==="digital")&&reward.status==="fulfilled"&&<button type="button" disabled={busy||note.trim().length<10||reference.trim().length<3||(reward.reward_type==="physical"&&disposition==="digital_access_revoked")||(reward.reward_type==="digital"&&disposition==="return_confirmed")} onClick={()=>void reverse(reward)}>Record return / cancellation / access revocation</button>}
  </li>)}</ul>
 </section>;
}