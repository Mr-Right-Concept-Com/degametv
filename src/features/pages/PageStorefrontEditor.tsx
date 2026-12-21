import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";

type Storefront={is_published:boolean;business_verification_id:string|null;legal_seller_name:string|null;contact_email:string|null;return_policy:string|null;terms_of_sale:string|null};
export function PageStorefrontEditor({client,pageId}:{client:SupabaseClient;pageId:string}){
 const [store,setStore]=useState<Storefront>({is_published:false,business_verification_id:null,legal_seller_name:null,contact_email:null,return_policy:null,terms_of_sale:null});
 const [businessVerificationId,setBusinessVerificationId]=useState("");
 const [contactEmail,setContactEmail]=useState("");
 const [returnPolicy,setReturnPolicy]=useState("");
 const [terms,setTerms]=useState("");
 const [publish,setPublish]=useState(false);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState<string|null>(null);
 const [message,setMessage]=useState<string|null>(null);
 useEffect(()=>{let active=true;void client.from("page_storefronts").select("is_published,business_verification_id,legal_seller_name,contact_email,return_policy,terms_of_sale").eq("page_id",pageId).maybeSingle().then(({data,error})=>{if(!active)return;if(error){setError(error.message);return;}if(data){setStore(data);setBusinessVerificationId(data.business_verification_id??"");setContactEmail(data.contact_email??"");setReturnPolicy(data.return_policy??"");setTerms(data.terms_of_sale??"");setPublish(data.is_published);}});return()=>{active=false;};},[client,pageId]);
 const save=async(e:FormEvent)=>{e.preventDefault();setBusy(true);setError(null);setMessage(null);try{
  const {data,error}=await client.rpc("upsert_page_storefront",{p_page_id:pageId,p_is_published:publish,p_business_verification_id:businessVerificationId||null,p_contact_email:contactEmail||null,p_return_policy:returnPolicy||null,p_terms_of_sale:terms||null});
  if(error)throw error;setStore(data as Storefront);setMessage("Storefront settings saved.");
 }catch(e){setError(e instanceof Error?e.message:"Storefront could not be saved.");}finally{setBusy(false);}};
 const submitVerification=async()=>{setBusy(true);setError(null);setMessage(null);try{const {error}=await client.rpc("submit_page_verification_request",{p_page_id:pageId,p_business_verification_id:businessVerificationId});if(error)throw error;setMessage("Verification request submitted for review.");}catch(e){setError(e instanceof Error?e.message:"Verification request failed.");}finally{setBusy(false);}};
 return <section aria-labelledby="page-storefront-title">
  <h2 id="page-storefront-title">Seller verification and storefront</h2>
  <form onSubmit={save}>
   <label>Verified business record ID <input value={businessVerificationId} onChange={e=>setBusinessVerificationId(e.target.value)} required /></label>
   <button type="button" disabled={busy||!businessVerificationId} onClick={()=>void submitVerification()}>Submit Page verification</button>
   <label>Store contact email <input type="email" value={contactEmail} onChange={e=>setContactEmail(e.target.value)} /></label>
   <label>Return policy <textarea value={returnPolicy} onChange={e=>setReturnPolicy(e.target.value)} rows={4} /></label>
   <label>Terms of sale <textarea value={terms} onChange={e=>setTerms(e.target.value)} rows={4} /></label>
   <label><input type="checkbox" checked={publish} onChange={e=>setPublish(e.target.checked)} /> Publish storefront</label>
   <button type="submit" disabled={busy}>Save storefront</button>
  </form>
  {error&&<p role="alert">{error}</p>}{message&&<p role="status">{message}</p>}
  {store.legal_seller_name&&<p>Legal seller: {store.legal_seller_name}</p>}
 </section>;
}