import { createServer } from "node:http";

const token = process.env.DEGAME_CI_PLAYBACK_TOKEN;
if (!token) throw new Error("DEGAME_CI_PLAYBACK_TOKEN is required for the isolated CI contract provider.");

const payments = new Map();
const capturedEmails = [];
const json = (response, status, payload) => {
  response.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  response.end(JSON.stringify(payload));
};
const readJson = async (request) => {
  let raw = "";
  for await (const chunk of request) {
    raw += chunk;
    if (raw.length > 65_536) throw new Error("payload_too_large");
  }
  return JSON.parse(raw);
};
const authorized = (request) => request.headers.authorization === `Bearer ${token}`;

const server = createServer(async (request, response) => {
  response.setHeader("Cache-Control", "no-store");
  const url = new URL(request.url ?? "/", "http://127.0.0.1:3000");

  if (request.method === "GET" && url.pathname === "/health") {
    return json(response, 200, { healthy: true });
  }

  if (request.method === "GET" && url.pathname === "/captured-email") {
    if (!authorized(request)) return json(response, 401, { error: "unauthorized" });
    const recipient = url.searchParams.get("to");
    const message = [...capturedEmails].reverse().find((item) => !recipient || item.to.includes(recipient)) ?? null;
    return json(response, 200, { message });
  }

  if (request.method !== "POST" || !["/authorize", "/checkout", "/verify", "/refund", "/send-email"].includes(url.pathname)) {
    return json(response, 404, { error: "not_found" });
  }
  if (!authorized(request)) return json(response, 401, { error: "unauthorized" });

  let body;
  try {
    body = await readJson(request);
  } catch (error) {
    return json(response, error instanceof Error && error.message === "payload_too_large" ? 413 : 400, { error: "invalid_json" });
  }

  if (url.pathname === "/authorize") {
    const ticketId = body?.entitlement?.ticket_id;
    const expiresAt = Date.parse(body?.entitlement?.expires_at ?? body?.entitlement?.valid_until ?? "");
    const sessionId = body?.session?.session_id ?? body?.session?.token_hash;
    if (typeof ticketId !== "string" || typeof sessionId !== "string" || !Number.isFinite(expiresAt)) {
      return json(response, 422, { error: "invalid_entitlement" });
    }
    const grantExpiry = Math.min(Date.now() + 30 * 60 * 1000, expiresAt);
    if (grantExpiry <= Date.now()) return json(response, 403, { error: "entitlement_expired" });
    return json(response, 200, {
      authorized: true,
      playback_url: "https://example.test/ci/fixture.m3u8",
      expires_at: new Date(grantExpiry).toISOString(),
    });
  }

  if (url.pathname === "/checkout") {
    const reference = body?.reference;
    const amountMinor = Number(body?.amount_minor);
    const currency = String(body?.currency ?? "").toUpperCase();
    if (typeof reference !== "string" || !Number.isSafeInteger(amountMinor) || amountMinor <= 0 || !/^[A-Z]{3}$/.test(currency)) {
      return json(response, 422, { error: "invalid_checkout" });
    }
    payments.set(reference, { amountMinor, currency });
    return json(response, 200, {
      authorized: true,
      checkout_url: `https://example.test/checkout/${encodeURIComponent(reference)}`,
      provider_checkout_id: `ci-checkout-${reference}`,
    });
  }

  if (url.pathname === "/verify") {
    const reference = body?.reference;
    const payment = typeof reference === "string" ? payments.get(reference) : null;
    if (!payment) return json(response, 404, { verified: false, status: "pending" });
    return json(response, 200, {
      verified: true,
      status: "paid",
      amount_minor: payment.amountMinor,
      currency: payment.currency,
      transaction_id: `ci-transaction-${reference}`,
    });
  }

  if (url.pathname === "/refund") {
    return json(response, 200, { refunded: true, status: "refunded" });
  }

  if (url.pathname === "/send-email") {
    const recipients = Array.isArray(body?.to) ? body.to.filter((item) => typeof item === "string") : [];
    if (!recipients.length || typeof body?.subject !== "string" || typeof body?.html !== "string") {
      return json(response, 422, { error: "invalid_email" });
    }
    const message = {
      to: recipients,
      subject: body.subject,
      html: body.html,
      text: typeof body.text === "string" ? body.text : "",
      capturedAt: new Date().toISOString(),
    };
    capturedEmails.push(message);
    return json(response, 200, { id: `ci-email-${capturedEmails.length}` });
  }

  return json(response, 404, { error: "not_found" });
});

server.listen(3000, "0.0.0.0", () => {
  process.stdout.write("Isolated DeGame payment, email and playback contract provider ready on port 3000.\n");
});
