import { test, expect } from "@playwright/test";
const url=process.env.VITE_SUPABASE_URL?.replace(/\/$/,"");
const token=process.env.DEGAME_E2E_PURCHASE_USER_ACCESS_TOKEN;
const anon=process.env.VITE_SUPABASE_ANON_KEY;
const screeningId=process.env.DEGAME_E2E_SCREENING_ID;
const seatId=process.env.DEGAME_E2E_AVAILABLE_SEAT_ID;
const screeningTicketId=process.env.DEGAME_E2E_PAID_SCREENING_TICKET_ID;
const subscriptionId=process.env.DEGAME_E2E_CANCELLABLE_SUBSCRIPTION_ID;
const ready=Boolean(url&&anon&&token&&screeningId&&seatId&&screeningTicketId&&subscriptionId);
const headers={apikey:anon??"",Authorization:`Bearer ${token??""}`,"Content-Type":"application/json"};

test.describe("Purchase, seat, wallet and subscription lifecycle — isolated staging",()=>{
 test.skip(!ready,"Requires isolated staging user, paid ticket, available seat and cancellable subscription. Tests perform real writes; no synthetic provider responses.");
 test("reserves a paid pass seat, reads wallet and schedules subscription cancellation",async({request})=>{
  const reserve=await request.post(`${url}/rest/v1/rpc/reserve_screening_seat`,{
   headers,data:{p_screening_id:screeningId,p_seat_id:seatId,p_screening_ticket_id:screeningTicketId,
    p_ticket_id:null,p_guest_payment_order_id:null,p_live_payment_order_id:null,p_hold_minutes:10},
  });
  const reserveBody=await reserve.text();
  expect(reserve.ok(),reserveBody).toBeTruthy();
  const reservation=JSON.parse(reserveBody);
  expect(reservation.success).toBe(true);
  expect(["held","confirmed"]).toContain(reservation.status);

  const duplicate=await request.post(`${url}/rest/v1/rpc/reserve_screening_seat`,{
   headers,data:{p_screening_id:screeningId,p_seat_id:seatId,p_screening_ticket_id:screeningTicketId,
    p_ticket_id:null,p_guest_payment_order_id:null,p_live_payment_order_id:null,p_hold_minutes:10},
  });
  expect(duplicate.ok()).toBe(false);

  const balances=await request.post(`${url}/rest/v1/rpc/get_my_personal_wallet_balances`,{headers,data:{}});
  const balancesText=await balances.text();
  expect(balances.ok(),balancesText).toBeTruthy();
  expect(Array.isArray(JSON.parse(balancesText))).toBe(true);

  const cancel=await request.post(`${url}/functions/v1/cancel-subscription`,{
   headers,data:{subscriptionId},
  });
  const cancelText=await cancel.text();
  expect(cancel.ok(),cancelText).toBeTruthy();
  const cancelBody=JSON.parse(cancelText);
  expect(cancelBody.success).toBe(true);
  expect(cancelBody.cancellation.cancel_at).toBeTruthy();
  expect(cancelBody.cancellation.already_cancelled).toBe(false);

  const cancelRetry=await request.post(`${url}/functions/v1/cancel-subscription`,{
   headers,data:{subscriptionId},
  });
  const retryText=await cancelRetry.text();
  expect(cancelRetry.ok(),retryText).toBeTruthy();
  const retryBody=JSON.parse(retryText);
  expect(retryBody.success).toBe(true);
  expect(retryBody.cancellation.already_cancelled).toBe(true);
  expect(retryBody.cancellation.cancel_at).toBe(cancelBody.cancellation.cancel_at);
 });
});