import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
type Withdrawal={id:string;user_id:string;amount:number;currency:string;bank_country:string;bank_name:string;account_name:string;status:string;created_at:string;approved_by:string|null;processing_by:string|null;payout_reference:string|null};
export function WithdrawalCenter({client}:{client:SupabaseClient}){
 const [rows,setRows]=useState<Withdrawal[]>([]);
 const [status,setStatus]=useState("pending");
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState<string|null>(null);
 const [message,setMessage]=useState<string|null>(null);
 const [providerKey,setProviderKey]=useState("");
 const [providerReference,setProviderReference]=useState("");
 const [failureReason,setFailureReason]=useState("");
 const load=useCallback(async()=>{setBusy(true);try{const {data,error}=await client.functions.invoke("manage-withdrawal-request",{body:{action:"list",status}});if(error)throw error;if(data?.error)throw new Error(data.error);setRows(data.requests??[]);setError(null);}catch(e){setError(e instanceof Error?e.message:"Withdrawal queue could not load.");}finally{setBusy(false);}},[client,status]);
 useEffect(()=>{void load();},[load]);
 const transition=async(id:string,action:"approve"|"reject"|"start_processing"|"complete_payout"|"fail_payout")=>{setBusy(true);setError(null);setMessage(null);try{const {data,error}=await client.functions.invoke("manage-withdrawal-request",{body:{action,requestId:id,adminNote:action==="reject"?"Rejected after finance review.":undefined,providerKey:action==="complete_payout"?providerKey:undefined,providerReference:action==="complete_payout"?providerReference:undefined,failureReason:action==="fail_payout"?failureReason:undefined}});if(error)throw error;if(data?.error)throw new Error(data.error);setMessage(({approve:"Withdrawal approved.",reject:"Withdrawal rejected.",start_processing:"Withdrawal moved to processing."})[action]);await load();}catch(e){setError(e instanceof Error?e.message:"Withdrawal transition failed.");}finally{setBusy(false);}};
 return <section aria-labelledby="withdrawal-center-title"><h2 id="withdrawal-center-title">Withdrawal requests</h2>
  <label>Provider key for confirmed transfer <input value={providerKey} onChange={e=>setProviderKey(e.target.value)} maxLength={120}/></label>
  <label>Provider transfer reference <input value={providerReference} onChange={e=>setProviderReference(e.target.value)} maxLength={180}/></label>
  <label>Failure reason <input value={failureReason} onChange={e=>setFailureReason(e.target.value)} maxLength={1000}/></label>
  <label>Filter <select value={status} onChange={e=>setStatus(e.target.value)}>{["pending","approved","rejected","processing","paid","failed"].map(v=><option key={v}>{v}</option>)}</select></label>
  {error&&<p role="alert">{error}</p>}{message&&<p role="status">{message}</p>}
  {busy&&<p>Loading…</p>}{!busy&&rows.length===0&&<p>No matching withdrawal requests.</p>}
  <ul>{rows.map(row=><li key={row.id}><strong>{row.amount} {row.currency}</strong> — {row.status}<p>{row.bank_name} · {row.account_name} · {row.bank_country}</p><p>Requester: {row.user_id}</p>
   {row.status==="pending"&&<><button disabled={busy} onClick={()=>void transition(row.id,"approve")}>Approve</button><button disabled={busy} onClick={()=>void transition(row.id,"reject")}>Reject</button></>}
   {row.status==="approved"&&<button disabled={busy} onClick={()=>void transition(row.id,"start_processing")}>Start processing</button>}
   {row.status==="processing"&&<><button disabled={busy||providerKey.trim().length<1||providerReference.trim().length<1} onClick={()=>void transition(row.id,"complete_payout")}>Record confirmed provider transfer</button><button disabled={busy||failureReason.trim().length<5} onClick={()=>void transition(row.id,"fail_payout")}>Record payout failure</button></>}
  </li>)}</ul>
 </section>;
}
export function WithdrawalRequestForm({client}:{client:SupabaseClient}){
 const [amount,setAmount]=useState("");const [currency,setCurrency]=useState("NGN");const [country,setCountry]=useState("NG");
 const [bank,setBank]=useState("");const [account,setAccount]=useState("");const [holder,setHolder]=useState("");
 const [busy,setBusy]=useState(false);const [error,setError]=useState<string|null>(null);const [message,setMessage]=useState<string|null>(null);
 const submit=async(e:FormEvent)=>{e.preventDefault();setBusy(true);setError(null);setMessage(null);try{
  const {data,error}=await client.functions.invoke("manage-withdrawal-request",{body:{action:"request",amount:Number(amount),currency,bankCountry:country,bankName:bank,accountNumber:account,accountName:holder}});
  if(error)throw error;if(data?.error)throw new Error(data.error);setMessage("Withdrawal request submitted.");setAmount("");setAccount("");
 }catch(e){setError(e instanceof Error?e.message:"Withdrawal request failed.");}finally{setBusy(false);}};
 return <form onSubmit={submit}><h2>Request a withdrawal</h2>
  <label>Amount <input type="number" min="0.01" step="0.01" value={amount} onChange={e=>setAmount(e.target.value)} required /></label>
  <label>Currency <input value={currency} maxLength={3} onChange={e=>setCurrency(e.target.value.toUpperCase())} required /></label>
  <label>Bank country <input value={country} maxLength={2} onChange={e=>setCountry(e.target.value.toUpperCase())} required /></label>
  <label>Bank name <input value={bank} onChange={e=>setBank(e.target.value)} required /></label>
  <label>Account name <input value={holder} onChange={e=>setHolder(e.target.value)} required /></label>
  <label>Account number <input type="password" autoComplete="off" value={account} onChange={e=>setAccount(e.target.value)} required /></label>
  <button disabled={busy}>Submit secure withdrawal request</button>
  {error&&<p role="alert">{error}</p>}{message&&<p role="status">{message}</p>}
 </form>;
}