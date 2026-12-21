import { test, expect, type APIRequestContext } from "@playwright/test";

const baseUrl=process.env.VITE_SUPABASE_URL?.replace(/\/$/,"");
const serviceKey=process.env.SUPABASE_SERVICE_ROLE_KEY;
const providerKey=process.env.DEGAME_RECONCILIATION_TEST_PROVIDER;
const reference=process.env.DEGAME_RECONCILIATION_TEST_REFERENCE;
const mode=process.env.DEGAME_RECONCILIATION_TEST_MODE;
const amount=Number(process.env.DEGAME_RECONCILIATION_TEST_AMOUNT_MINOR);
const currency=process.env.DEGAME_RECONCILIATION_TEST_CURRENCY?.toUpperCase();
const ready=Boolean(baseUrl&&serviceKey&&providerKey&&reference&&mode==="test"&&Number.isSafeInteger(amount)&&amount>0&&/^[A-Z]{3}$/.test(currency??""));
const headers=()=>({apikey:serviceKey!,Authorization:`Bearer ${serviceKey}`,"Content-Type":"application/json"});
async function enqueue(request:APIRequestContext,reason:string){
 const response=await request.post(`${baseUrl}/rest/v1/rpc/enqueue_payment_reconciliation_job`,{
  headers:headers(),data:{p_provider_key:providerKey,p_payment_reference:reference,p_payment_mode:mode,
   p_expected_amount_minor:amount,p_expected_currency:currency,p_reason:reason},
 });
 const body=await response.text();expect(response.ok(),body).toBeTruthy();return JSON.parse(body) as string;
}
async function runWorker(request:APIRequestContext){
 const response=await request.post(`${baseUrl}/functions/v1/payment-reconciliation-worker`,{headers:headers(),data:{batchSize:10}});
 const body=await response.text();expect(response.ok(),body).toBeTruthy();return JSON.parse(body);
}
async function rows(request:APIRequestContext,table:string,query:string){
 const response=await request.get(`${baseUrl}/rest/v1/${table}?${query}`,{headers:headers()});
 const body=await response.text();expect(response.ok(),body).toBeTruthy();return JSON.parse(body);
}

test.describe("Payment reconciliation — real isolated test-mode provider transaction",()=>{
 test.skip(!ready,"Requires an operator-provisioned real test-mode provider transaction and isolated staging service-role credentials; live-mode transactions are deliberately excluded.");
 test("fulfils the canonical order once before completing reconciliation and remains idempotent on replay",async({request})=>{
  const jobId=await enqueue(request,"authenticated_e2e_provider_reconciliation");
  const first=await runWorker(request);
  expect(first.processed).toBeGreaterThan(0);

  const job=await rows(request,"payment_reconciliation_jobs",`id=eq.${jobId}&select=id,status,attempts,provider_status,provider_transaction_id,last_error_code`);
  expect(job).toHaveLength(1);
  expect(job[0].status).toBe("completed");
  expect(job[0].attempts).toBeGreaterThan(0);

  let fulfilmentIdentity:string;
  if(reference!.startsWith("DTVL_")){
   const order=await rows(request,"live_payment_orders",`provider_reference=eq.${encodeURIComponent(reference!)}&select=id,status,user_id,email_sent_at`);
   expect(order).toHaveLength(1);expect(order[0].status).toBe("paid");
   const tickets=await rows(request,"tickets",`metadata->>payment_reference=eq.${encodeURIComponent(reference!)}&select=id`);
   expect(tickets).toHaveLength(1);fulfilmentIdentity=tickets[0].id;
  }else if(reference!.startsWith("DTVG_")){
   const order=await rows(request,"event_contributions",`provider_reference=eq.${encodeURIComponent(reference!)}&select=id,status`);
   expect(order).toHaveLength(1);expect(order[0].status).toBe("paid");fulfilmentIdentity=order[0].id;
   const holds=await rows(request,"event_settlement_holds",`source_id=eq.${fulfilmentIdentity}&select=id`);
   expect(holds).toHaveLength(1);
  }else if(reference!.startsWith("DTVW_")){
   const order=await rows(request,"wallet_topup_orders",`provider_reference=eq.${encodeURIComponent(reference!)}&select=id,status`);
   expect(order).toHaveLength(1);expect(order[0].status).toBe("paid");fulfilmentIdentity=order[0].id;
   const credits=await rows(request,"personal_wallet_ledger",`idempotency_key=eq.topup%3A${fulfilmentIdentity}&select=id`);
   expect(credits).toHaveLength(1);
  }else{
   const order=await rows(request,"guest_payment_orders",`provider_reference=eq.${encodeURIComponent(reference!)}&select=id,ticket_id,status`);
   expect(order).toHaveLength(1);expect(order[0].status).toBe("paid");fulfilmentIdentity=order[0].ticket_id;
   const tickets=await rows(request,"screening_tickets",`id=eq.${fulfilmentIdentity}&select=id,payment_status`);
   expect(tickets).toHaveLength(1);expect(tickets[0].payment_status).toBe("completed");
  }

  // A second independent reconciliation job for the same paid transaction
  // must converge on the existing fulfilment, never issue another ticket/credit.
  const replayJobId=await enqueue(request,"authenticated_e2e_provider_reconciliation_replay");
  const replay=await runWorker(request);
  expect(replay.processed).toBeGreaterThan(0);
  const replayJob=await rows(request,"payment_reconciliation_jobs",`id=eq.${replayJobId}&select=id,status`);
  expect(replayJob).toHaveLength(1);expect(replayJob[0].status).toBe("completed");

  if(reference!.startsWith("DTVL_")){
   const tickets=await rows(request,"tickets",`metadata->>payment_reference=eq.${encodeURIComponent(reference!)}&select=id`);
   expect(tickets).toHaveLength(1);expect(tickets[0].id).toBe(fulfilmentIdentity);
  }else if(reference!.startsWith("DTVG_")){
   const holds=await rows(request,"event_settlement_holds",`source_id=eq.${fulfilmentIdentity}&select=id`);
   expect(holds).toHaveLength(1);
  }else if(reference!.startsWith("DTVW_")){
   const credits=await rows(request,"personal_wallet_ledger",`idempotency_key=eq.topup%3A${fulfilmentIdentity}&select=id`);
   expect(credits).toHaveLength(1);
  }else{
   const order=await rows(request,"guest_payment_orders",`provider_reference=eq.${encodeURIComponent(reference!)}&select=ticket_id`);
   expect(order).toHaveLength(1);expect(order[0].ticket_id).toBe(fulfilmentIdentity);
  }
 });
});
