import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, startTransition, type ReactNode } from "react";
import { invokeFn } from "@/lib/invokeFn";
import { useAuth } from "@/hooks/useAuth";

type RuntimeCountry = {country_code:string;currency_code:string;currency_symbol:string|null;locale_code:string;timezone_name:string|null;metadata?:Record<string,unknown>};
type RuntimeConfig = {
 webAppUrl?:string|null;
 geo:{countryCode:string|null;source:string};
 locale:string;
 language:string;
 timezone:string;
 currency:string;
 baseCurrency:string;
 currencySymbol:string|null;
 countryCurrency:RuntimeCountry|null;
 countries:RuntimeCountry[];
 features:Array<{key:string;enabled:boolean}>;
 releases:Array<{key:string;version:string;rolloutId:string}>;
 generatedAt:string;
 cohortId:string;
};
type RuntimeState = {config:RuntimeConfig|null;loading:boolean;error:string|null;refresh:(force?:boolean)=>Promise<void>};
const RuntimeContext=createContext<RuntimeState>({config:null,loading:true,error:null,refresh:async()=>undefined});
const CONFIG_TIMEOUT_MS=7_000;
function visitorId(){
 if(typeof window==="undefined")return "00000000-0000-4000-8000-000000000000";
 try {
  let id=window.localStorage.getItem("degame_runtime_visitor");
  if(!id||! /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)){
   const bytes=crypto.getRandomValues(new Uint8Array(16));
   bytes[6]=(bytes[6]&0x0f)|0x40;bytes[8]=(bytes[8]&0x3f)|0x80;
   const hex=Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
   id=`${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
   window.localStorage.setItem("degame_runtime_visitor",id);
  }
  return id;
 } catch {
  return "00000000-0000-4000-8000-000000000000";
 }
}
export function RuntimeConfigProvider({children}:{children:ReactNode}){
 const {user}=useAuth();
 const [config,setConfig]=useState<RuntimeConfig|null>(null);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState<string|null>(null);
 const mountedRef=useRef(false);
 const requestIdRef=useRef(0);
 const lastRefreshAtRef=useRef(0);
 const hasConfigRef=useRef(false);
 hasConfigRef.current=Boolean(config);
 const refresh=useCallback(async(force=false)=>{
  const now=Date.now();
  if(!force&&now-lastRefreshAtRef.current<15_000)return;
  lastRefreshAtRef.current=now;
  const requestId=++requestIdRef.current;
  if(mountedRef.current&&!hasConfigRef.current)startTransition(()=>setLoading(true));
  startTransition(()=>setError(null));
  let timeout:ReturnType<typeof setTimeout>|undefined;
  try {
   const request=invokeFn<RuntimeConfig>("runtime-config",{visitorId:user?.id??visitorId()});
   const result=await Promise.race([
    request,
    new Promise<never>((_,reject)=>{timeout=setTimeout(()=>reject(new Error("Platform availability check timed out after 7 seconds.")),CONFIG_TIMEOUT_MS);}),
   ]);
   if(!result.ok)throw new Error(result.error??"Platform configuration could not be loaded.");
   if(!result.data)throw new Error("Platform configuration returned an empty response.");
   if(mountedRef.current&&requestId===requestIdRef.current){
    startTransition(()=>setConfig(result.data ?? null));
    hasConfigRef.current=true;
   }
  } catch(cause) {
   const reason=cause instanceof Error?cause.message:"Platform availability could not be checked.";
   if(mountedRef.current&&requestId===requestIdRef.current)startTransition(()=>setError(reason));
  } finally {
   if(timeout!==undefined)clearTimeout(timeout);
   if(mountedRef.current&&requestId===requestIdRef.current)startTransition(()=>setLoading(false));
  }
 },[user?.id]);
 useEffect(()=>{
  mountedRef.current=true;
  void refresh(true);
  const timer=window.setInterval(()=>void refresh(),5*60_000);
  const onFocus=()=>{if(Date.now()-lastRefreshAtRef.current>=2*60_000)void refresh();};
  window.addEventListener("focus",onFocus);
  return()=>{
   mountedRef.current=false;
   requestIdRef.current+=1;
   window.clearInterval(timer);
   window.removeEventListener("focus",onFocus);
  };
 },[refresh]);
 const value=useMemo(()=>({config,loading,error,refresh}),[config,loading,error,refresh]);
 return <RuntimeContext.Provider value={value}>{children}</RuntimeContext.Provider>;
}
export function useRuntimeConfig(){return useContext(RuntimeContext);}
