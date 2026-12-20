import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";

const apiUrl = process.env.SUPABASE_API_URL;
const appUrl = process.env.DEGAME_APP_URL;
const anonKey = process.env.SUPABASE_ANON_KEY;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = process.env.CI_VIEWER_EMAIL;
const password = process.env.CI_VIEWER_PASSWORD;

for (const [name, value] of Object.entries({ apiUrl, appUrl, anonKey, serviceRoleKey, email, password })) {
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

// No external payment provider is approved in the isolated test environment.
// The viewer wallet remains available, but guest checkout must not advertise a provider.
const paymentMethods = expectOk(await request("/functions/v1/list-payment-methods", {
  token: anonKey,
  headers: { Authorization: `Bearer ${accessToken}` },
}), "Read enabled payment methods");
assert.deepEqual(paymentMethods.methods, [], "Unconfigured external payment providers must remain unavailable.");

const screeningDetails = expectOk(await request(
  `/rest/v1/screenings?select=tenant_id,content_id,base_currency&id=eq.${screening.id}`,
  { token: serviceRoleKey },
), "Read screening ownership for claim fixture");
assert.equal(screeningDetails.length, 1);
assert.ok(screeningDetails[0].tenant_id);
assert.ok(screeningDetails[0].base_currency);
const screeningOwner = expectOk(await request(
  `/rest/v1/content?select=creator_id&id=eq.${screeningDetails[0].content_id}`,
  { token: serviceRoleKey },
), "Read screening creator ownership");
assert.equal(screeningOwner.length, 1);
assert.notEqual(screeningOwner[0].creator_id, viewerId, "The viewer fixture must not own the screening.");

const rawClaimToken = randomBytes(32).toString("hex");
const claimTokenHash = createHash("sha256").update(rawClaimToken).digest("hex");
const claimTicketId = crypto.randomUUID();
const claimTicket = expectOk(await request("/rest/v1/tickets", {
  method: "POST",
  token: serviceRoleKey,
  headers: { Prefer: "return=representation" },
  body: {
    id: claimTicketId,
    tenant_id: screeningDetails[0].tenant_id,
    content_id: screeningDetails[0].content_id,
    ticket_type: "live",
    ticket_code: randomBytes(16).toString("hex").toUpperCase(),
    price: 0,
    currency: screeningDetails[0].base_currency,
    valid_from: new Date(Date.now() - 60_000).toISOString(),
    valid_until: new Date(Date.now() + 60 * 60_000).toISOString(),
    metadata: { screening_id: screening.id, payment_reference: `CI-CLAIM-${crypto.randomUUID()}` },
    guest_email: email,
    claim_token_hash: claimTokenHash,
  },
}), "Seed an issued guest live pass for claim acceptance");
assert.equal(claimTicket[0].id, claimTicketId);

const claimResult = expectOk(await request("/rest/v1/rpc/claim_live_guest_ticket", {
  method: "POST",
  token: anonKey,
  headers: { Authorization: `Bearer ${accessToken}` },
  body: { p_token_hash: claimTokenHash },
}), "Claim guest ticket using the verified purchase email");
assert.equal(claimResult.claimed, true);
assert.equal(claimResult.ticket_id, claimTicketId);

const claimedTicket = expectOk(await request(
  `/rest/v1/tickets?select=id,user_id,guest_email,claim_token_hash,claimed_at&id=eq.${claimTicketId}`,
  { token: serviceRoleKey },
), "Verify guest ticket claim state");
assert.equal(claimedTicket[0].user_id, viewerId);
assert.equal(claimedTicket[0].guest_email, null);
assert.equal(claimedTicket[0].claim_token_hash, null);
assert.ok(claimedTicket[0].claimed_at);

const claimedEntitlements = expectOk(await request(
  `/rest/v1/user_ticket_entitlements?select=entitlement_id,source_type,entitlement_status,is_active&entitlement_id=eq.${claimTicketId}`,
  { token: anonKey, headers: { Authorization: `Bearer ${accessToken}` } },
), "Verify claimed live pass appears in My Seats");
assert.equal(claimedEntitlements.length, 1);
assert.equal(claimedEntitlements[0].source_type, "live");
assert.equal(claimedEntitlements[0].is_active, true);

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
