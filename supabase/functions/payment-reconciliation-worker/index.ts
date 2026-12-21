import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { z } from "npm:zod@3";
import { createServiceClient } from "../_shared/supabase.ts";
import { loadPaymentProviderRegistry, paymentProviderAdapters } from "../_shared/payments/registry.ts";

const bodySchema=z.object({batchSize:z.number().int().min(1).max(20).default(10)}).strict();
const json=(status:number,body:Record<string,unknown>)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
const safeEqual=(a:string,b:string)=>{if(a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0;};

serve(async(req:Request)=>{
 if(req.method!=="POST")return json(405,{error:"Method not allowed."});
 const url=Deno.env.get("SUPABASE_URL"),service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!url||!service)return json(503,{error:"Reconciliation worker is not configured."});
 const authorization=req.headers.get("Authorization")??"";
 if(!safeEqual(authorization,`Bearer ${service}`))return json(401,{error:"Service authorization required."});
 const parsed=bodySchema.safeParse(await req.json().catch(()=>({})));
 if(!parsed.success)return json(400,{error:"Invalid reconciliation batch request."});
 const db=createServiceClient(url,service);
 try{
  const {data:claimed,error:claimError}=await db.rpc("claim_payment_reconciliation_jobs",{p_limit:parsed.data.batchSize,p_lease_seconds:90});
  if(claimError||!Array.isArray(claimed))return json(503,{error:"Reconciliation jobs could not be claimed safely."});
  if(claimed.length===0)return json(200,{processed:0,results:[]});
  const providers=await loadPaymentProviderRegistry(db,{
   runtimeEnvironment:Deno.env.get("DEGAME_RUNTIME_ENVIRONMENT")??null,
   allowTestProviders:Deno.env.get("DEGAME_ALLOW_TEST_PAYMENT_PROVIDERS")??null,
   runtimeUrl:url,
   canonicalRuntimeUrl:Deno.env.get("DEGAME_CANONICAL_RUNTIME_URL")??null,
  });
  const results:Record<string,unknown>[]=[];
  for(const raw of claimed){
   if(!raw||typeof raw!=="object")continue;
   const job=raw as Record<string,unknown>;
   const id=String(job.id??""),lease=String(job.lease_token??"");
   const providerKey=String(job.provider_key??""),reference=String(job.payment_reference??"");
   const mode=job.payment_mode==="live"?"live":"test";
   try{
    const provider=providers.find(p=>p.provider_key===providerKey&&p.is_live===(mode==="live"));
    const adapter=paymentProviderAdapters.get(providerKey);
    if(!provider||!adapter)throw new Error("provider_runtime_unavailable");
    const verified=await adapter.verifyTransaction(reference,provider);
    const expectedAmount=Number(job.expected_amount_minor);
    const expectedCurrency=String(job.expected_currency??"").toUpperCase();
    const matches=verified.status==="paid"&&Number.isSafeInteger(verified.amountMinor)&&verified.amountMinor===expectedAmount&&verified.currency===expectedCurrency;
    const outcome=matches?"completed":verified.status==="paid"?"mismatch":verified.status==="failed"||verified.status==="refunded"?"mismatch":null;
    if(outcome){
     const {data,error}=await db.rpc("complete_payment_reconciliation_job",{
      p_job_id:id,p_lease_token:lease,p_outcome:outcome,p_provider_status:verified.status,
      p_provider_transaction_id:verified.rawId,
     });
     if(error||data!==true)throw new Error("reconciliation_lease_lost");
     results.push({jobId:id,outcome,providerStatus:verified.status});
    }else{
     const attempts=Number(job.attempts)||1;
     const delay=Math.min(3600,30*Math.pow(2,Math.min(attempts-1,7)));
     const {data,error}=await db.rpc("fail_payment_reconciliation_job",{
      p_job_id:id,p_lease_token:lease,p_error_code:"provider_status_pending",p_retry_after_seconds:delay,
     });
     if(error)throw error;
     results.push({jobId:id,outcome:data??"failed",providerStatus:verified.status});
    }
   }catch(error){
    const attempts=Number(job.attempts)||1;
    const delay=Math.min(3600,30*Math.pow(2,Math.min(attempts-1,7)));
    const code=error instanceof Error?error.message:"reconciliation_provider_error";
    const {data,error:failError}=await db.rpc("fail_payment_reconciliation_job",{
     p_job_id:id,p_lease_token:lease,p_error_code:code,p_retry_after_seconds:delay,
    });
    results.push({jobId:id,outcome:failError?"lease_lost":data??"failed"});
   }
  }
  return json(200,{processed:results.length,results});
 }catch(error){
  console.error("payment-reconciliation-worker",error);
  return json(503,{error:"Reconciliation batch could not be completed."});
 }
});
