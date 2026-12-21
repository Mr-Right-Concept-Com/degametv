import { test, expect } from "@playwright/test";
const url=process.env.VITE_SUPABASE_URL?.replace(/\/$/,"");
const anon=process.env.VITE_SUPABASE_ANON_KEY;
const requester=process.env.DEGAME_PAYOUT_REQUESTER_ACCESS_TOKEN;
const approver=process.env.DEGAME_PAYOUT_APPROVER_ACCESS_TOKEN;
const processor=process.env.DEGAME_PAYOUT_PROCESSOR_ACCESS_TOKEN;
const amount=Number(process.env.DEGAME_PAYOUT_TEST_AMOUNT);
const currency=process.env.DEGAME_PAYOUT_TEST_CURRENCY;
const bankCountry=process.env.DEGAME_PAYOUT_TEST_BANK_COUNTRY;
const bankName=process.env.DEGAME_PAYOUT_TEST_BANK_NAME;
const accountNumber=process.env.DEGAME_PAYOUT_TEST_ACCOUNT_NUMBER;
const accountName=process.env.DEGAME_PAYOUT_TEST_ACCOUNT_NAME;
const payoutProviderKey=process.env.DEGAME_PAYOUT_TEST_PROVIDER_KEY;
const payoutProviderReference=process.env.DEGAME_PAYOUT_TEST_PROVIDER_REFERENCE;
const refundAdmin=process.env.DEGAME_REFUND_ADMIN_ACCESS_TOKEN;
const refundTicketId=process.env.DEGAME_REFUND_PAID_TICKET_ID;
const payoutReady=Boolean(url&&anon&&requester&&approver&&processor&&Number.isFinite(amount)&&amount>0&&currency&&bankCountry&&bankName&&accountNumber&&accountName&&payoutProviderKey&&payoutProviderReference);
const refundReady=Boolean(url&&anon&&refundAdmin&&refundTicketId);
const headers=(token:string)=>({apikey:anon!,Authorization:`Bearer ${token}`,"Content-Type":"application/json"});

test.describe("Refund and payout approval lifecycle — isolated staging",()=>{
 test.skip(!refundReady,"Requires a real paid staging ticket and super-admin session; performs an external provider refund.");
 test("requests and confirms a real provider refund",async({request})=>{
  const response=await request.post(`${url}/functions/v1/process-refund`,{
   headers:headers(refundAdmin!),data:{ticketId:refundTicketId,reason:"Authenticated staging refund E2E."},
  });
  const body=await response.text();expect(response.ok(),body).toBeTruthy();
  const result=JSON.parse(body);expect(result.success).toBe(true);
 });
 test.skip(!payoutReady,"Requires isolated staging payout requester, two distinct super-admins, and operator-approved bank test details.");
 test("enforces requester, approver and processor separation",async({request})=>{
  const created=await request.post(`${url}/functions/v1/manage-withdrawal-request`,{
   headers:headers(requester!),data:{action:"request",amount,currency,bankCountry,bankName,accountNumber,accountName},
  });
  const createdText=await created.text();expect(created.ok(),createdText).toBeTruthy();
  const requestId=JSON.parse(createdText).request.id;

  const approved=await request.post(`${url}/functions/v1/manage-withdrawal-request`,{
   headers:headers(approver!),data:{action:"approve",requestId,adminNote:"Staging payout approval."},
  });
  const approvedText=await approved.text();expect(approved.ok(),approvedText).toBeTruthy();
  expect(JSON.parse(approvedText).request.status).toBe("approved");

  const sameActor=await request.post(`${url}/functions/v1/manage-withdrawal-request`,{
   headers:headers(approver!),data:{action:"start_processing",requestId},
  });
  expect(sameActor.status()).toBe(403);

  const started=await request.post(`${url}/functions/v1/manage-withdrawal-request`,{
   headers:headers(processor!),data:{action:"start_processing",requestId},
  });
  const startedText=await started.text();expect(started.ok(),startedText).toBeTruthy();
  expect(JSON.parse(startedText).request.status).toBe("processing");

  const paid=await request.post(`${url}/functions/v1/manage-withdrawal-request`,{
   headers:headers(processor!),data:{action:"complete_payout",requestId,
    providerKey:payoutProviderKey,providerReference:payoutProviderReference},
  });
  const paidText=await paid.text();expect(paid.ok(),paidText).toBeTruthy();
  expect(JSON.parse(paidText).request.status).toBe("paid");
  expect(JSON.parse(paidText).request.payout_provider_key).toBe(payoutProviderKey);
  expect(JSON.parse(paidText).request.payout_reference).toBe(payoutProviderReference);

  const failedRequest=await request.post(`${url}/functions/v1/manage-withdrawal-request`,{
   headers:headers(requester!),data:{action:"request",amount,currency,bankCountry,bankName,accountNumber,accountName},
  });
  const failedRequestText=await failedRequest.text();expect(failedRequest.ok(),failedRequestText).toBeTruthy();
  const failedRequestId=JSON.parse(failedRequestText).request.id;
  const secondApproval=await request.post(`${url}/functions/v1/manage-withdrawal-request`,{
   headers:headers(approver!),data:{action:"approve",requestId:failedRequestId,adminNote:"Second staging payout approval."},
  });
  const secondApprovalText=await secondApproval.text();expect(secondApproval.ok(),secondApprovalText).toBeTruthy();
  const secondProcessing=await request.post(`${url}/functions/v1/manage-withdrawal-request`,{
   headers:headers(processor!),data:{action:"start_processing",requestId:failedRequestId},
  });
  const secondProcessingText=await secondProcessing.text();expect(secondProcessing.ok(),secondProcessingText).toBeTruthy();
  const failed=await request.post(`${url}/functions/v1/manage-withdrawal-request`,{
   headers:headers(processor!),data:{action:"fail_payout",requestId:failedRequestId,failureReason:"Staging provider transfer declined."},
  });
  const failedText=await failed.text();expect(failed.ok(),failedText).toBeTruthy();
  expect(JSON.parse(failedText).request.status).toBe("failed");
 });
});