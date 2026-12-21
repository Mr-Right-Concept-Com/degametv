import { test, expect } from "@playwright/test";

const baseUrl=process.env.VITE_SUPABASE_URL?.replace(/\/$/,"");
const serviceKey=process.env.SUPABASE_SERVICE_ROLE_KEY;
const providerKey=process.env.DEGAME_RECONCILIATION_TEST_PROVIDER;
const reference=process.env.DEGAME_RECONCILIATION_TEST_REFERENCE;
const mode=process.env.DEGAME_RECONCILIATION_TEST_MODE;
const amount=Number(process.env.DEGAME_RECONCILIATION_TEST_AMOUNT_MINOR);
const currency=process.env.DEGAME_RECONCILIATION_TEST_CURRENCY?.toUpperCase();
const ready=Boolean(baseUrl&&serviceKey&&providerKey&&reference&&(mode==="test"||mode==="live")&&Number.isSafeInteger(amount)&&amount>0&&/^[A-Z]{3}$/.test(currency??""));

test.describe("Payment reconciliation — real provider transaction",()=>{
 test.skip(!ready,"Requires an operator-provisioned real provider transaction and isolated staging service-role credentials; no simulated provider response is accepted.");
 test("claims, verifies and records the provider transaction",async({request})=>{
  const headers={apikey:serviceKey!,Authorization:`Bearer ${serviceKey}`,"Content-Type":"application/json"};
  const enqueue=await request.post(`${baseUrl}/rest/v1/rpc/enqueue_payment_reconciliation_job`,{
   headers,data:{p_provider_key:providerKey,p_payment_reference:reference,p_payment_mode:mode,
    p_expected_amount_minor:amount,p_expected_currency:currency,p_reason:"authenticated_e2e_provider_reconciliation"},
  });
  const enqueueText=await enqueue.text();
  expect(enqueue.ok(),enqueueText).toBeTruthy();
  const jobId=JSON.parse(enqueueText) as string;
  expect(jobId).toBeTruthy();

  const run=await request.post(`${baseUrl}/functions/v1/payment-reconciliation-worker`,{
   headers,data:{batchSize:10},
  });
  const runText=await run.text();
  expect(run.ok(),runText).toBeTruthy();
  const runBody=JSON.parse(runText);
  expect(runBody.processed).toBeGreaterThan(0);

  const read=await request.get(`${baseUrl}/rest/v1/payment_reconciliation_jobs?id=eq.${jobId}&select=id,status,attempts,provider_status,provider_transaction_id,last_error_code`,{headers});
  expect(read.ok(),await read.text()).toBeTruthy();
  const rows=await read.json();
  expect(rows).toHaveLength(1);
  expect(rows[0].status).toBe("completed");
  expect(rows[0].attempts).toBeGreaterThan(0);
 });
});
