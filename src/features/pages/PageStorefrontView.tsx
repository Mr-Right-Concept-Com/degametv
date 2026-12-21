import { useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
type PublicStorefront={legal_seller_name:string;contact_email:string|null;return_policy:string|null;terms_of_sale:string|null};
export function PageStorefrontView({client,pageId}:{client:SupabaseClient;pageId:string}){
 const [store,setStore]=useState<PublicStorefront|null>(null);const [error,setError]=useState<string|null>(null);
 useEffect(()=>{let active=true;void client.from("page_storefronts").select("legal_seller_name,contact_email,return_policy,terms_of_sale").eq("page_id",pageId).eq("is_published",true).maybeSingle().then(({data,error})=>{if(!active)return;if(error)setError(error.message);else setStore(data);});return()=>{active=false;};},[client,pageId]);
 if(error)return <p role="alert">Seller information is temporarily unavailable.</p>;
 if(!store)return <p>Storefront not published.</p>;
 return <section aria-label="Seller information"><h2>Seller information</h2><p>Legal seller: {store.legal_seller_name}</p>{store.contact_email&&<p>Contact: <a href={`mailto:${store.contact_email}`}>{store.contact_email}</a></p>}{store.return_policy&&<section><h3>Returns</h3><p>{store.return_policy}</p></section>}{store.terms_of_sale&&<section><h3>Terms of sale</h3><p>{store.terms_of_sale}</p></section>}</section>;
}