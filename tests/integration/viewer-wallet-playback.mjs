import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";

const apiUrl = process.env.SUPABASE_API_URL;
const appUrl = process.env.DEGAME_APP_URL;
const anonKey = process.env.SUPABASE_ANON_KEY;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = process.env.CI_VIEWER_EMAIL;
const password = process.env.CI_VIEWER_PASSWORD;
const providerToken = process.env.DEGAME_CI_PLAYBACK_TOKEN;

for (const [name, value] of Object.entries({ apiUrl, appUrl, anonKey, serviceRoleKey, email, password, providerToken })) {
  if (!value) throw new Error(`Missing required isolated viewer journey setting: ${name}`);
}

async function request(path, { method = "GET", token = anonKey, body, headers = {} } = {}) {
  const response = await fetch(new URL(path, apiUrl), {
    method,
    headers: {
      apikey: token,
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...headers,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const payload = await response.json().catch(() => null);
  return { status: response.status, payload };
}

function expectOk(result, label) {
  assert.ok(result.status >= 200 && result.status < 300, `${label} failed (${result.status}): ${JSON.stringify(result.payload)}`);
  assert.ok(result.payload && typeof result.payload === "object", `${label} returned no JSON object`);
  return result.payload;
}

let loginResponse;
for (let attempt = 1; attempt <= 5; attempt += 1) {
  loginResponse = await request("/auth/v1/token?grant_type=password", {
    method: "POST",
    body: { email, password },
  });
  if (loginResponse.status === 200 || loginResponse.status < 500 || attempt === 5) break;
  await new Promise((resolve) => setTimeout(resolve, attempt * 1_000));
}
const login = expectOk(loginResponse, "Viewer sign-in");
assert.equal(typeof login.access_token, "string", "Viewer sign-in must return an access token");
assert.equal(typeof login.user?.id, "string", "Viewer sign-in must return the viewer identity");
const accessToken = login.access_token;
const viewerId = login.user.id;

const whatsOnResponse = await fetch(new URL("/api/public/whats-on", appUrl), {
  headers: { "API-Version": "1" },
});
const whatsOn = expectOk({
  status: whatsOnResponse.status,
  payload: await whatsOnResponse.json(),
}, "Public What's On API");
const screening = [...(whatsOn.items ?? []), ...(whatsOn.past ?? [])]
  .find(item => item.slug === "ci-viewer-journey");
assert.ok(screening, "The published CI replay must appear in the real What's On API");

const eventResponse = await fetch(new URL(`/api/public/events/${screening.id}`, appUrl), {
  headers: { "API-Version": "1" },
});
const eventDetail = expectOk({
  status: eventResponse.status,
  payload: await eventResponse.json(),
}, "Public event detail API");
assert.equal(eventDetail.id, screening.id);
assert.equal(eventDetail.slug, "ci-viewer-journey");

const catalogue = expectOk(await request(
  `/rest/v1/public_screenings_catalog?select=id,title,slug,lifecycle&slug=eq.ci-viewer-journey`,
), "Canonical public screening catalogue view");
assert.equal(catalogue.length, 1, "The canonical catalogue view must contain the CI replay exactly once");
assert.equal(catalogue[0].id, screening.id);

const checkout = expectOk(await request("/functions/v1/process-payment", {
  method: "POST",
  token: anonKey,
  headers: { Authorization: `Bearer ${accessToken}` },
  body: {
    method: "personal_wallet",
    email,
    screeningId: screening.id,
    location: "nigeria",
    countryCode: "NG",
    currency: "NGN",
  },
}), "Personal Wallet ticket checkout");
assert.equal(checkout.success, true);
assert.equal(checkout.walletPaid, true, "The internal wallet transaction must settle the ticket");
assert.match(checkout.ticketId, /^[0-9a-f-]{36}$/i);
assert.match(checkout.watchCode, /^[0-9a-f]{40}$/i);
assert.match(checkout.reference, /^DTVW_[A-Za-z0-9]+$/);

const entitlementUrl = new URL("/rest/v1/user_ticket_entitlements", apiUrl);
entitlementUrl.search = new URLSearchParams({
  select: "entitlement_id,source_type,payment_status,entitlement_status,is_active",
  entitlement_id: `eq.${checkout.ticketId}`,
}).toString();
const entitlementResult = await fetch(entitlementUrl, {
  headers: { apikey: anonKey, Authorization: `Bearer ${accessToken}` },
});
const entitlements = await entitlementResult.json();
assert.equal(entitlementResult.status, 200, "Authenticated viewer must be able to read their canonical entitlement");
assert.equal(entitlements.length, 1, "Checkout must create exactly one canonical entitlement");
assert.equal(entitlements[0].source_type, "screening");
assert.equal(entitlements[0].entitlement_status, "active");
assert.equal(entitlements[0].is_active, true);

// Exercise the same versioned My Seats contract used by authenticated clients.
const myPassesResponse = await fetch(new URL("/api/public/passes", appUrl), {
  headers: { "API-Version": "1", Authorization: `Bearer ${accessToken}` },
});
const myPasses = expectOk({
  status: myPassesResponse.status,
  payload: await myPassesResponse.json(),
}, "Authenticated My Seats API");
const issuedPass = (myPasses.passes ?? []).find(pass => pass.id === checkout.ticketId);
assert.ok(issuedPass, "A settled ticket must appear in the viewer's canonical My Seats response");
assert.equal(issuedPass.status, "active");
assert.equal(issuedPass.eventId, screening.id);
assert.equal(Object.hasOwn(issuedPass, "watchCode"), false, "My Seats must not expose playback credentials");
assert.equal(Object.hasOwn(issuedPass, "ticketCode"), false, "My Seats must not expose raw ticket credentials");

const anonymousMyPassesResponse = await fetch(new URL("/api/public/passes", appUrl), {
  headers: { "API-Version": "1" },
});
assert.ok(
  anonymousMyPassesResponse.status === 401 || anonymousMyPassesResponse.status === 403,
  "Anonymous callers must not read authenticated My Seats",
);

const anonymousEntitlementResponse = await fetch(entitlementUrl, {
  headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` },
});
const anonymousEntitlements = await anonymousEntitlementResponse.json().catch(() => []);
assert.ok(
  anonymousEntitlementResponse.status >= 400 || anonymousEntitlements.length === 0,
  "Anonymous callers must never read a viewer's ticket entitlement",
);

const ticketValidation = expectOk(await request("/functions/v1/validate-watch-code", {
  method: "POST",
  token: anonKey,
  headers: { Authorization: `Bearer ${accessToken}`, "cf-ipcountry": "NG" },
  body: { watchCode: checkout.watchCode, email },
}), "Watch-code validation");
assert.equal(ticketValidation.success, true);
assert.equal(ticketValidation.ticket?.id, checkout.ticketId);

const deniedEmail = await request("/functions/v1/validate-watch-code", {
  method: "POST",
  token: anonKey,
  headers: { "cf-ipcountry": "NG" },
  body: { watchCode: checkout.watchCode, email: "other-viewer@example.invalid" },
});
assert.equal(deniedEmail.status, 403, "A watch code must not be usable with a different email address");

const playback = expectOk(await request("/functions/v1/get-playback-url", {
  method: "POST",
  token: anonKey,
  headers: { "cf-ipcountry": "NG" },
  body: { watchCode: checkout.watchCode, email, sessionId: crypto.randomUUID() },
}), "Secure playback authorization");
assert.equal(playback.success, true);
assert.ok(playback.provider.startsWith("ci-local-media"), "Playback must use one of the isolated CI provider endpoints");
assert.equal(new URL(playback.playbackUrl).origin, "https://example.test");
assert.ok(Date.parse(playback.expiresAt) > Date.now(), "Playback grant must be time-bound and unexpired");

// The isolated CI provider is registered only in test mode. Production provider selection remains registry-driven.
const paymentMethods = expectOk(await request("/functions/v1/list-payment-methods", {
  token: anonKey,
  headers: { Authorization: `Bearer ${accessToken}` },
}), "Read enabled payment methods");
assert.equal(paymentMethods.methods.length, 1, "CI must expose exactly one isolated test payment provider.");
const paymentMethod = paymentMethods.methods[0];
assert.equal(paymentMethod.mode, "test");
assert.equal(paymentMethod.available, true);
assert.ok(paymentMethod.supportedCurrencies.includes("NGN"));

const screeningDetails = expectOk(await request(
  `/rest/v1/screenings?select=tenant_id,content_id,base_currency&id=eq.${screening.id}`,
  { token: serviceRoleKey },
), "Read screening ownership for live checkout");
assert.equal(screeningDetails.length, 1);
assert.ok(screeningDetails[0].tenant_id);
assert.ok(screeningDetails[0].base_currency);
const screeningOwner = expectOk(await request(
  `/rest/v1/content?select=creator_id&id=eq.${screeningDetails[0].content_id}`,
  { token: serviceRoleKey },
), "Read screening creator ownership");
assert.equal(screeningOwner.length, 1);
assert.notEqual(screeningOwner[0].creator_id, viewerId, "The viewer fixture must not own the screening.");

const liveProviders = expectOk(await request(
  "/rest/v1/service_provider_bindings?select=provider_key&capability=eq.live_streaming&enabled=eq.true&is_live=eq.false&removed_at=is.null&order=priority.asc&limit=1",
  { token: serviceRoleKey },
), "Read isolated live playback provider binding");
assert.equal(liveProviders.length, 1, "The isolated live playback contract provider must be registered.");
const liveProviderKey = liveProviders[0].provider_key;
const liveStreamId = crypto.randomUUID();
const liveStream = expectOk(await request("/rest/v1/live_streams", {
  method: "POST",
  token: serviceRoleKey,
  headers: { Prefer: "return=representation" },
  body: {
    id: liveStreamId,
    tenant_id: screeningDetails[0].tenant_id,
    creator_id: screeningOwner[0].creator_id ?? "00000000-0000-4000-8000-000000000001",
    title: `${screening.title} CI live entry`,
    stream_key: randomBytes(24).toString("hex"),
    status: "live",
    screening_id: screening.id,
    playback_url: "https://example.test/ci/fixture.m3u8",
    metadata: {
      screening_id: screening.id,
      provider: liveProviderKey,
      provider_mode: "test",
      provider_reference: `CI-LIVE-${crypto.randomUUID()}`,
    },
  },
}), "Provision isolated live stream");
assert.equal(liveStream[0].id, liveStreamId);

const liveCheckout = expectOk(await request("/functions/v1/process-live-payment", {
  method: "POST",
  token: anonKey,
  headers: { "cf-ipcountry": "NG" },
  body: {
    screeningId: screening.id,
    ticketType: "live",
    email,
    countryCode: "NG",
    currency: "NGN",
    method: paymentMethod.id,
  },
}), "Guest live ticket checkout");
assert.equal(liveCheckout.success, true);
assert.equal(liveCheckout.provider, paymentMethod.id);
assert.equal(new URL(liveCheckout.checkoutUrl).origin, "https://example.test");
assert.match(liveCheckout.reference, /^DTVL_[A-Za-z0-9]+$/);

const livePayment = expectOk(await request("/functions/v1/payment-status", {
  method: "POST",
  token: anonKey,
  body: { reference: liveCheckout.reference },
}), "Verify guest live payment and issue pass");
assert.equal(livePayment.status, "paid");
assert.equal(livePayment.emailSent, true, "The receipt and claim email must be accepted by the isolated email provider.");

const capturedResponse = await fetch(
  `http://127.0.0.1:3000/captured-email?to=${encodeURIComponent(email)}`,
  { headers: { Authorization: `Bearer ${providerToken}` } },
);
const capturedPayload = await capturedResponse.json().catch(() => null);
assert.equal(capturedResponse.status, 200, "The isolated email provider must expose its CI-only captured message.");
const capturedMessage = capturedPayload?.message;
assert.ok(capturedMessage, "A receipt message must be captured for the guest checkout email.");
const claimUrlMatch = String(capturedMessage.text ?? "").match(/https:\/\/[^\s"'<>]+\/live\/claim\?token=[A-Za-z0-9_-]+/)
  ?? String(capturedMessage.html ?? "").match(/https:\/\/[^\s"'<>]+\/live\/claim\?token=[A-Za-z0-9_-]+/);
assert.ok(claimUrlMatch?.[0], "The receipt must contain the one-time live claim link.");
const claimToken = new URL(claimUrlMatch[0]).searchParams.get("token");
assert.ok(claimToken, "The live claim link must contain its one-time token.");
const claimTokenHash = createHash("sha256").update(claimToken).digest("hex");

const liveOrders = expectOk(await request(
  `/rest/v1/live_payment_orders?select=id,status,provider_mode,stream_id&provider_reference=eq.${encodeURIComponent(liveCheckout.reference)}`,
  { token: serviceRoleKey },
), "Verify settled live payment order");
assert.equal(liveOrders.length, 1);
assert.equal(liveOrders[0].status, "paid");
assert.equal(liveOrders[0].provider_mode, "test");
assert.equal(liveOrders[0].stream_id, liveStreamId);

const issuedTickets = expectOk(await request(
  `/rest/v1/tickets?select=id,user_id,guest_email,claim_token_hash,claimed_at,stream_id,ticket_type&stream_id=eq.${liveStreamId}&guest_email=eq.${encodeURIComponent(email)}&order=created_at.desc&limit=1`,
  { token: serviceRoleKey },
), "Verify pass issuance after provider confirmation");
assert.equal(issuedTickets.length, 1);
const claimTicketId = issuedTickets[0].id;
assert.equal(issuedTickets[0].guest_email, email);
assert.equal(issuedTickets[0].claim_token_hash, claimTokenHash);
assert.equal(issuedTickets[0].stream_id, liveStreamId);
assert.equal(issuedTickets[0].ticket_type, "live");

const claimResult = expectOk(await request("/rest/v1/rpc/claim_live_guest_ticket", {
  method: "POST",
  token: anonKey,
  headers: { Authorization: `Bearer ${accessToken}` },
  body: { p_token_hash: claimTokenHash },
}), "Claim provider-paid guest ticket using receipt token");
assert.equal(claimResult.claimed, true);
// The canonical claim RPC deliberately returns only a boolean; verify ownership below by the known ticket id.

const claimedTicket = expectOk(await request(
  `/rest/v1/tickets?select=id,user_id,guest_email,claim_token_hash,claimed_at,stream_id&id=eq.${claimTicketId}`,
  { token: serviceRoleKey },
), "Verify guest ticket claim state");
assert.equal(claimedTicket[0].user_id, viewerId);
assert.equal(claimedTicket[0].guest_email, null);
assert.equal(claimedTicket[0].claim_token_hash, null);
assert.equal(claimedTicket[0].stream_id, liveStreamId);
assert.ok(claimedTicket[0].claimed_at);

const claimedEntitlements = expectOk(await request(
  `/rest/v1/user_ticket_entitlements?select=entitlement_id,source_type,entitlement_status,is_active&entitlement_id=eq.${claimTicketId}`,
  { token: anonKey, headers: { Authorization: `Bearer ${accessToken}` } },
), "Verify claimed live pass appears in My Seats");
assert.equal(claimedEntitlements.length, 1);
assert.equal(claimedEntitlements[0].source_type, "live");
assert.equal(claimedEntitlements[0].is_active, true);

const roomResolution = expectOk(await request("/functions/v1/resolve-live-stream-screening", {
  method: "POST",
  token: anonKey,
  headers: { Authorization: `Bearer ${accessToken}` },
  body: { streamId: liveStreamId },
}), "Resolve the authenticated viewer's entitled live room");
assert.equal(roomResolution.screeningId, screening.id);
assert.equal(roomResolution.isHost, false);

const deniedRoomResolution = await request("/functions/v1/resolve-live-stream-screening", {
  method: "POST",
  token: anonKey,
  body: { streamId: liveStreamId },
});
assert.ok([401, 403].includes(deniedRoomResolution.status), "Unauthenticated callers must be denied");

const claimedPassResponse = await fetch(new URL("/api/public/passes", appUrl), {
  headers: { "API-Version": "1", Authorization: `Bearer ${accessToken}` },
});
const claimedPasses = expectOk({
  status: claimedPassResponse.status,
  payload: await claimedPassResponse.json(),
}, "My Seats after guest claim");
const claimedPass = claimedPasses.passes?.find((pass) => pass.id === claimTicketId);
assert.ok(claimedPass, "The claimed guest ticket must appear in the unified My Seats API.");
assert.equal(claimedPass.status, "active");
assert.equal(claimedPass.eventTitle, screening.title);
assert.equal(Object.hasOwn(claimedPass, "watchCode"), false);
assert.equal(Object.hasOwn(claimedPass, "ticketCode"), false);

const liveEntry = expectOk(await request("/functions/v1/authorize-live-playback", {
  method: "POST",
  token: anonKey,
  headers: { Authorization: `Bearer ${accessToken}`, "cf-ipcountry": "NG" },
  body: { streamId: liveStreamId, mode: "live" },
}), "Enter claimed guest live pass");
assert.equal(liveEntry.success, true);
assert.equal(new URL(liveEntry.playbackUrl).origin, "https://example.test");
assert.ok(Date.parse(liveEntry.expiresAt) > Date.now());
assert.equal(typeof liveEntry.sessionToken, "string");


const analyticsDenied = await request("/functions/v1/creator-analytics", {
  method: "POST",
  token: anonKey,
  headers: { Authorization: `Bearer ${accessToken}` },
  body: { screeningId: screening.id },
});
assert.equal(analyticsDenied.status, 404, "A viewer must not read another creator's screening analytics.");
assert.equal(analyticsDenied.payload?.error, "Screening not found.");

const adminAnalyticsDenied = await request("/functions/v1/admin-analytics-overview", {
  method: "POST",
  token: anonKey,
  headers: { Authorization: `Bearer ${accessToken}` },
  body: { range: "7d" },
});
assert.equal(adminAnalyticsDenied.status, 403, "A viewer must not read platform-wide analytics.");

const orderUrl = new URL("/rest/v1/guest_payment_orders", apiUrl);
orderUrl.search = new URLSearchParams({
  select: "status,provider_mode,provider_reference,ticket_id",
  ticket_id: `eq.${checkout.ticketId}`,
}).toString();
const ordersResponse = await fetch(orderUrl, {
  headers: { apikey: serviceRoleKey, Authorization: `Bearer ${serviceRoleKey}` },
});
const orders = await ordersResponse.json();
assert.equal(ordersResponse.status, 200);
assert.equal(orders.length, 1);
assert.equal(orders[0].status, "paid");
assert.equal(orders[0].provider_mode, "wallet");
assert.equal(orders[0].provider_reference, checkout.reference);

const receiptStatus = expectOk(await request("/functions/v1/payment-status", {
  method: "POST",
  token: anonKey,
  headers: { Authorization: `Bearer ${accessToken}` },
  body: { reference: checkout.reference },
}), "Confirm ticket receipt delivery state");
assert.equal(receiptStatus.status, "paid");
assert.equal(typeof receiptStatus.emailSent, "boolean");
assert.equal(Object.hasOwn(receiptStatus, "ticketCode"), false);
assert.equal(Object.hasOwn(receiptStatus, "watchCode"), false);
const receiptRetry = expectOk(await request("/functions/v1/payment-status", {
  method: "POST",
  token: anonKey,
  headers: { Authorization: `Bearer ${accessToken}` },
  body: { reference: checkout.reference },
}), "Retry pending receipt delivery without re-settling payment");
assert.equal(receiptRetry.status, "paid");
assert.equal(typeof receiptRetry.emailSent, "boolean");

const safeWithdrawals = await request(
  `/rest/v1/withdrawal_requests?select=id,user_id,amount,currency,bank_country,status,created_at,bank_name&user_id=eq.${viewerId}`,
  { token: anonKey, headers: { Authorization: `Bearer ${accessToken}` } },
);
assert.equal(safeWithdrawals.status, 200, "Viewer earnings screen must read its safe withdrawal projection.");
const privateWithdrawalDetails = await request(
  `/rest/v1/withdrawal_requests?select=account_number&user_id=eq.${viewerId}`,
  { token: anonKey, headers: { Authorization: `Bearer ${accessToken}` } },
);
assert.ok([401,403].includes(privateWithdrawalDetails.status), "Bank account numbers must never be readable by browser roles.");

const ledgerUrl = new URL("/rest/v1/personal_wallet_ledger", apiUrl);
ledgerUrl.search = new URLSearchParams({
  select: "entry_type,amount_minor,reference",
  user_id: `eq.${viewerId}`,
  reference: `eq.${checkout.reference}`,
}).toString();
const ledgerResponse = await fetch(ledgerUrl, {
  headers: { apikey: serviceRoleKey, Authorization: `Bearer ${serviceRoleKey}` },
});
const ledger = await ledgerResponse.json();
assert.equal(ledgerResponse.status, 200);
assert.equal(ledger.length, 1);
assert.equal(ledger[0].entry_type, "ticket_debit");
assert.equal(Number(ledger[0].amount_minor), 500000);

const walletUrl = new URL("/rest/v1/personal_wallet_accounts", apiUrl);
walletUrl.search = new URLSearchParams({
  select: "currency,balance_minor",
  user_id: `eq.${viewerId}`,
  currency: "eq.NGN",
}).toString();
const walletResponse = await fetch(walletUrl, {
  headers: { apikey: serviceRoleKey, Authorization: `Bearer ${serviceRoleKey}` },
});
const wallets = await walletResponse.json();
assert.equal(walletResponse.status, 200);
assert.equal(wallets.length, 1);
assert.equal(Number(wallets[0].balance_minor), 500000, "The wallet must be debited exactly once");

console.log(JSON.stringify({
  journey: "public-catalogue -> sign-in -> wallet-checkout -> canonical-entitlement -> watch-code -> playback-grant",
  viewerId,
  screeningId: screening.id,
  ticketId: checkout.ticketId,
  paymentReference: checkout.reference,
  entitlementStatus: entitlements[0].entitlement_status,
  paymentMode: orders[0].provider_mode,
  playbackProvider: playback.provider,
  playbackOrigin: new URL(playback.playbackUrl).origin,
  walletBalanceAfterMinor: Number(wallets[0].balance_minor),
  unauthorizedEmailDenied: true,
}, null, 2));
