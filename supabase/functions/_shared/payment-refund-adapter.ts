export type PaymentRefundAdapterKey = "paystack" | "stripe" | "flutterwave" | "generic";

export type PaymentRefundConfig = {
  providerKey: string;
  settings: Record<string, unknown>;
  baseUrl: string;
  endpoint: string;
  credential: string;
  reference: string;
  transactionId: string;
  amountMinor: number;
  amountMajor: number;
  currency: string;
  reason: string;
  refundId: string;
  ticketId?: string | null;
  contributionId?: string | null;
};

export type PaymentRefundRequest = {
  adapter: PaymentRefundAdapterKey;
  url: URL;
  headers: Record<string, string>;
  body: string;
};

export type NormalizedPaymentRefund = {
  succeeded: boolean;
  pending: boolean;
  providerRefundId: string | null;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

export function buildPaymentRefundRequest(config: PaymentRefundConfig): PaymentRefundRequest {
  const configured = String(config.settings.refund_adapter ?? config.settings.adapter ?? config.providerKey).trim().toLowerCase();
  if (configured !== "paystack" && configured !== "stripe" && configured !== "flutterwave" && configured !== "generic") {
    throw new Error("unsupported_payment_refund_adapter");
  }
  const adapter = configured as PaymentRefundAdapterKey;
  const path = config.endpoint
    .replace("{transaction_id}", encodeURIComponent(config.transactionId))
    .replace("{reference}", encodeURIComponent(config.reference));
  const url = new URL(path, config.baseUrl);
  if (url.origin !== new URL(config.baseUrl).origin) throw new Error("payment_refund_host_mismatch");

  let payload: Record<string, unknown>;
  if (adapter === "paystack") {
    payload = { transaction: config.transactionId, amount: config.amountMinor, customer_note: config.reason };
  } else if (adapter === "stripe") {
    payload = {
      payment_intent: config.transactionId,
      amount: config.amountMinor,
      reason: "requested_by_customer",
      metadata: {
        degame_ticket_id: config.ticketId ?? null,
        degame_contribution_id: config.contributionId ?? null,
        reason: config.reason,
      },
    };
  } else if (adapter === "flutterwave") {
    payload = { amount: config.amountMajor, reason: config.reason };
  } else {
    payload = {
      reference: config.reference,
      transaction_id: config.transactionId,
      amount_minor: config.amountMinor,
      currency: config.currency,
      reason: config.reason,
    };
  }

  const authHeader = typeof config.settings.credential_header === "string"
    ? config.settings.credential_header
    : "Authorization";
  const authPrefix = typeof config.settings.credential_prefix === "string"
    ? config.settings.credential_prefix
    : "Bearer ";
  return {
    adapter,
    url,
    headers: {
      [authHeader]: authPrefix + config.credential,
      "Content-Type": "application/json",
      Accept: "application/json",
      "Idempotency-Key": config.refundId,
    },
    body: JSON.stringify(payload),
  };
}

export function parsePaymentRefundResponse(
  adapter: PaymentRefundAdapterKey,
  responseOk: boolean,
  payload: unknown,
): NormalizedPaymentRefund {
  if (!responseOk || !isRecord(payload)) return { succeeded: false, pending: false, providerRefundId: null };
  const data = isRecord(payload.data) ? payload.data : {};

  if (adapter === "paystack") {
    const state = String(data.status ?? "").toLowerCase();
    return {
      succeeded: payload.status === true && state === "processed",
      pending: payload.status === true && state === "pending",
      providerRefundId: data.id === undefined || data.id === null ? null : String(data.id),
    };
  }
  if (adapter === "stripe") {
    return {
      succeeded: payload.status === "succeeded",
      pending: payload.status === "pending",
      providerRefundId: typeof payload.id === "string" ? payload.id : null,
    };
  }
  if (adapter === "flutterwave") {
    const state = String(data.status ?? payload.status ?? "").toLowerCase();
    return {
      succeeded: payload.status === "success" && state === "success",
      pending: state === "pending",
      providerRefundId: data.id === undefined || data.id === null ? null : String(data.id),
    };
  }
  return {
    succeeded: payload.refunded === true && payload.status === "succeeded",
    pending: payload.status === "pending",
    providerRefundId: typeof payload.refund_id === "string" ? payload.refund_id : null,
  };
}

export function isPaymentRefundAdapterKey(value: unknown): value is PaymentRefundAdapterKey {
  return typeof value === "string" && ["paystack", "stripe", "flutterwave", "generic"].includes(value.trim().toLowerCase());
}
