export type PaymentProtocolAdapterKey = "paystack" | "stripe" | "flutterwave" | "generic";

export type PaymentVerificationConfig = {
  providerKey: string;
  settings: Record<string, unknown>;
  baseUrl: string;
  endpoint: string;
  credential: string;
  reference: string;
  checkoutId?: string | null;
};

export type PaymentVerificationRequest = {
  adapter: PaymentProtocolAdapterKey;
  url: URL;
  method: "GET" | "POST";
  headers: Record<string, string>;
  body?: string;
};

export type NormalizedPaymentVerification = {
  verified: boolean;
  status: string;
  amountMinor: number;
  currency: string;
  transactionId: string;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

export function resolvePaymentProtocolAdapter(
  settings: Record<string, unknown>,
  providerKey: string,
  operation: "verification" | "webhook" = "verification",
): PaymentProtocolAdapterKey {
  const configured = operation === "webhook"
    ? settings.webhook_adapter ?? settings.adapter ?? providerKey
    : settings.verification_adapter ?? settings.adapter ?? providerKey;
  const key = String(configured).trim().toLowerCase();
  if (key === "paystack" || key === "stripe" || key === "flutterwave" || key === "generic") return key;
  throw new Error("unsupported_payment_protocol_adapter");
}

export function buildPaymentVerificationRequest(
  config: PaymentVerificationConfig,
): PaymentVerificationRequest {
  const adapter = resolvePaymentProtocolAdapter(config.settings, config.providerKey);
  const settings = config.settings;
  const verificationReference = adapter === "stripe" ? (config.checkoutId || config.reference) : config.reference;
  const path = adapter === "paystack"
    ? config.endpoint.replace(/\/$/, "") + "/" + encodeURIComponent(config.reference)
    : config.endpoint.replace("{reference}", encodeURIComponent(verificationReference));
  const url = new URL(path, config.baseUrl);
  if (url.origin !== new URL(config.baseUrl).origin) throw new Error("payment_verification_host_mismatch");

  const method = adapter === "paystack" || adapter === "stripe" || config.endpoint.includes("{reference}")
    ? "GET"
    : String(settings.verify_method ?? "POST").toUpperCase() === "GET" ? "GET" : "POST";
  const referenceMode = String(settings.verify_reference_mode ?? "body");
  const referenceField = String(settings.verify_reference_field ?? (adapter === "flutterwave" ? "tx_ref" : "reference"));
  if (method === "GET" && !config.endpoint.includes("{reference}") && adapter !== "paystack") {
    url.searchParams.set(String(settings.verify_reference_param ?? "reference"), verificationReference);
  }

  const authHeader = typeof settings.credential_header === "string" ? settings.credential_header : "Authorization";
  const authPrefix = typeof settings.credential_prefix === "string" ? settings.credential_prefix : "Bearer ";
  return {
    adapter,
    url,
    method,
    headers: {
      [authHeader]: authPrefix + config.credential,
      Accept: "application/json",
      ...(method === "POST" ? { "Content-Type": "application/json" } : {}),
    },
    ...(method === "POST" ? {
      body: JSON.stringify(referenceMode === "query" ? {} : { [referenceField]: config.reference }),
    } : {}),
  };
}

function currencyMinorUnits(currency: string): number {
  if (!/^[A-Z]{3}$/.test(currency)) return 2;
  try {
    return new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;
  } catch {
    return 2;
  }
}

export function parsePaymentVerificationResponse(
  adapter: PaymentProtocolAdapterKey,
  responseOk: boolean,
  payload: unknown,
  reference: string,
): NormalizedPaymentVerification {
  const pending = { verified: false, status: "pending", amountMinor: 0, currency: "", transactionId: reference };
  if (!responseOk || !isRecord(payload)) return pending;
  const data = isRecord(payload.data) ? payload.data : {};

  if (adapter === "paystack") {
    return {
      verified: payload.status === true && data.status === "success",
      status: String(data.status ?? "pending"),
      amountMinor: Number(data.amount),
      currency: String(data.currency ?? "").toUpperCase(),
      transactionId: String(data.id ?? reference),
    };
  }
  if (adapter === "stripe") {
    return {
      verified: payload.payment_status === "paid",
      status: String(payload.payment_status ?? "pending"),
      amountMinor: Number(payload.amount_total),
      currency: String(payload.currency ?? "").toUpperCase(),
      transactionId: String(payload.payment_intent ?? payload.id ?? reference),
    };
  }
  if (adapter === "flutterwave") {
    const currency = String(data.currency ?? "").toUpperCase();
    const amountMajor = Number(data.amount);
    return {
      verified: payload.status === "success" && data.status === "successful",
      status: String(data.status ?? "pending"),
      amountMinor: Math.round(amountMajor * Math.pow(10, currencyMinorUnits(currency))),
      currency,
      transactionId: String(data.id ?? reference),
    };
  }
  return {
    verified: payload.verified === true && payload.status === "paid",
    status: String(payload.status ?? "pending"),
    amountMinor: Number(payload.amount_minor),
    currency: String(payload.currency ?? "").toUpperCase(),
    transactionId: String(payload.transaction_id ?? reference),
  };
}

const toHex = (bytes: ArrayBuffer) =>
  Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");

async function hmac(secret: string, message: string, algorithm: "SHA-256" | "SHA-512"): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: algorithm },
    false,
    ["sign"],
  );
  return toHex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message)));
}

function constantTimeEqual(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let mismatch = 0;
  for (let index = 0; index < left.length; index++) mismatch |= left.charCodeAt(index) ^ right.charCodeAt(index);
  return mismatch === 0;
}

export function expectedPaymentSuccessEvent(
  settings: Record<string, unknown>,
  providerKey: string,
): string {
  if (typeof settings.success_event === "string") return settings.success_event;
  const adapter = resolvePaymentProtocolAdapter(settings, providerKey, "webhook");
  if (adapter === "paystack") return "charge.success";
  if (adapter === "stripe") return "checkout.session.completed";
  if (adapter === "flutterwave") return "charge.completed";
  return "payment.succeeded";
}

export async function verifyPaymentWebhookSignature(
  settings: Record<string, unknown>,
  providerKey: string,
  secret: string,
  headers: Headers,
  rawBody: string,
): Promise<boolean> {
  const adapter = resolvePaymentProtocolAdapter(settings, providerKey, "webhook");
  const signatureHeader = typeof settings.signature_header === "string"
    ? settings.signature_header
    : adapter === "paystack" ? "x-paystack-signature"
    : adapter === "stripe" ? "stripe-signature"
    : adapter === "flutterwave" ? "verif-hash"
    : "x-provider-signature";
  const signature = headers.get(signatureHeader) || "";
  const signatureAlgorithm = String(settings.signature_algorithm ?? (
    adapter === "paystack" ? "paystack_hmac_sha512"
    : adapter === "stripe" ? "stripe_hmac_sha256"
    : adapter === "flutterwave" ? "flutterwave_verif_hash"
    : "hmac_sha256"
  ));

  if (signatureAlgorithm === "flutterwave_verif_hash") return constantTimeEqual(signature, secret);
  if (signatureAlgorithm === "stripe_hmac_sha256") {
    const parts = Object.fromEntries(signature.split(",").map((part) => part.trim().split("=", 2)));
    const timestamp = Number(parts.t);
    if (!Number.isFinite(timestamp) || Math.abs(Date.now() / 1000 - timestamp) > 300 || typeof parts.v1 !== "string") return false;
    const expected = await hmac(secret, String(parts.t) + "." + rawBody, "SHA-256");
    return constantTimeEqual(parts.v1.toLowerCase(), expected.toLowerCase());
  }

  // Paystack's documented SHA-512 alias must remain SHA-512. The previous
  // fallback treated the accepted "SHA-512" setting as SHA-256, rejecting every
  // otherwise-valid Paystack webhook signature.
  const normalizedAlgorithm = signatureAlgorithm.trim().toLowerCase().replace(/-/g, "_");
  const algorithm = normalizedAlgorithm === "paystack_hmac_sha512" || normalizedAlgorithm === "sha_512"
    ? "SHA-512"
    : "SHA-256";
  const expected = await hmac(secret, rawBody, algorithm);
  const normalized = signature.toLowerCase().replace(/^sha256=/, "").replace(/^sha512=/, "");
  return constantTimeEqual(normalized, expected.toLowerCase());
}

export type NormalizedPaymentWebhookEvent = {
  eventName: string;
  reference: string | null;
  transactionId: string | null;
  /** Provider-issued envelope identity, when the gateway supplies one. */
  providerEventId: string | null;
};

/** Provider-specific webhook envelope fields are parsed only inside this adapter module. */
export function normalizePaymentWebhookEvent(
  settings: Record<string, unknown>,
  providerKey: string,
  payload: unknown,
): NormalizedPaymentWebhookEvent {
  const adapter = resolvePaymentProtocolAdapter(settings, providerKey, "webhook");
  const event = isRecord(payload) ? payload : {};
  const data = isRecord(event.data) ? event.data : {};
  const object = isRecord(data.object) ? data.object : data;
  const metadata = isRecord(object.metadata) ? object.metadata : {};
  let reference: unknown = null;
  let transactionId: unknown = null;

  if (adapter === "paystack") {
    reference = data.reference ?? object.reference;
    transactionId = data.id ?? object.id;
  } else if (adapter === "flutterwave") {
    reference = data.tx_ref ?? data.reference ?? object.tx_ref;
    transactionId = data.id ?? object.id;
  } else if (adapter === "stripe") {
    reference = object.client_reference_id ?? metadata.reference ?? data.reference;
    transactionId = object.payment_intent ?? object.id;
  } else {
    reference = data.reference ?? event.reference ?? object.reference;
    transactionId = data.transaction_id ?? data.id ?? object.transaction_id;
  }

  const providerEventId = event.event_id ?? event.id;
  return {
    eventName: String(event.event ?? event.type ?? ""),
    reference: typeof reference === "string" ? reference : null,
    transactionId: transactionId === undefined || transactionId === null ? null : String(transactionId),
    providerEventId: typeof providerEventId === "string" || typeof providerEventId === "number"
      ? String(providerEventId)
      : null,
  };
}

/** Initial routing cannot know the provider until it has the order reference; probe registered envelope adapters. */
export function extractPaymentWebhookReference(payload: unknown): string | null {
  for (const adapter of ["paystack", "stripe", "flutterwave", "generic"] as const) {
    const normalized = normalizePaymentWebhookEvent({}, adapter, payload);
    if (normalized.reference) return normalized.reference;
  }
  return null;
}

export function isPaymentProtocolAdapterKey(value: unknown): value is PaymentProtocolAdapterKey {
  return typeof value === "string" && ["paystack", "stripe", "flutterwave", "generic"].includes(value.trim().toLowerCase());
}

export function isPaymentSignatureAlgorithm(value: unknown): boolean {
  return typeof value === "string" && [
    "paystack_hmac_sha512", "stripe_hmac_sha256", "flutterwave_verif_hash",
    "hmac_sha256", "SHA-256", "SHA-512",
  ].includes(value);
}
