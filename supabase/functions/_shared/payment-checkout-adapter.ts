export type PaymentCheckoutAdapterKey = "paystack" | "stripe" | "flutterwave" | "generic";

export type PaymentCheckoutConfig = {
  providerKey: string;
  credential: string;
  settings: Record<string, unknown>;
};

export type PaymentCheckoutInput = {
  email: string;
  amountMinor: number;
  amountMajor: number;
  currency: string;
  reference: string;
  callbackUrl: string;
  metadata: Record<string, unknown>;
  productName: string;
  description?: string;
};

export type PaymentCheckoutRequest = {
  adapter: PaymentCheckoutAdapterKey;
  headers: Record<string, string>;
  body: string;
};

export type PaymentCheckoutResult = {
  checkoutUrl: string | null;
  checkoutId: string | null;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

export function resolvePaymentCheckoutAdapter(
  settings: Record<string, unknown>,
  providerKey: string,
): PaymentCheckoutAdapterKey {
  const configured = String(settings.checkout_adapter ?? settings.adapter ?? providerKey).trim().toLowerCase();
  if (configured === "paystack" || configured === "stripe" || configured === "flutterwave" || configured === "generic") {
    return configured;
  }
  throw new Error("unsupported_payment_adapter");
}

/**
 * Provider wire formats are intentionally isolated here. Domain workflows pass
 * DeGame checkout intent and receive a normalized HTTP request.
 */
export function buildPaymentCheckoutRequest(
  config: PaymentCheckoutConfig,
  input: PaymentCheckoutInput,
): PaymentCheckoutRequest {
  const adapter = resolvePaymentCheckoutAdapter(config.settings, config.providerKey);
  const authHeader = typeof config.settings.credential_header === "string"
    ? config.settings.credential_header
    : "Authorization";
  const authPrefix = typeof config.settings.credential_prefix === "string"
    ? config.settings.credential_prefix
    : "Bearer ";

  let body: string;
  let contentType = "application/json";

  if (adapter === "stripe") {
    const callbackSeparator = input.callbackUrl.includes("?") ? "&" : "?";
    const form = new URLSearchParams({
      mode: "payment",
      success_url: input.callbackUrl + callbackSeparator + "session_id={CHECKOUT_SESSION_ID}",
      cancel_url: input.callbackUrl,
      customer_email: input.email,
      client_reference_id: input.reference,
      "line_items[0][price_data][currency]": input.currency.toLowerCase(),
      "line_items[0][price_data][unit_amount]": String(input.amountMinor),
      "line_items[0][price_data][product_data][name]": input.productName,
      "line_items[0][quantity]": "1",
      "metadata[reference]": input.reference,
      ...Object.fromEntries(Object.entries(input.metadata).filter(([, value]) => value !== undefined && value !== null).map(([key, value]) => ["metadata[" + key + "]", String(value)])),
    });
    body = form.toString();
    contentType = "application/x-www-form-urlencoded";
  } else if (adapter === "paystack") {
    body = JSON.stringify({
      email: input.email,
      amount: input.amountMinor,
      currency: input.currency,
      reference: input.reference,
      callback_url: input.callbackUrl,
      metadata: input.metadata,
    });
  } else if (adapter === "flutterwave") {
    body = JSON.stringify({
      tx_ref: input.reference,
      amount: input.amountMajor,
      currency: input.currency,
      redirect_url: input.callbackUrl,
      customer: { email: input.email },
      customizations: { title: input.productName, description: input.description ?? input.productName },
      meta: input.metadata,
    });
  } else {
    body = JSON.stringify({
      customer: { email: input.email },
      amount_minor: input.amountMinor,
      currency: input.currency,
      reference: input.reference,
      callback_url: input.callbackUrl,
      metadata: input.metadata,
    });
  }

  return {
    adapter,
    headers: {
      [authHeader]: authPrefix + config.credential,
      "Content-Type": contentType,
      Accept: "application/json",
    },
    body,
  };
}

/** Convert provider-specific checkout responses into a DeGame-owned result. */
export function parsePaymentCheckoutResponse(
  adapter: PaymentCheckoutAdapterKey,
  responseOk: boolean,
  payload: unknown,
  fallbackReference: string,
): PaymentCheckoutResult {
  if (!responseOk || !isRecord(payload)) return { checkoutUrl: null, checkoutId: null };
  const data = isRecord(payload.data) ? payload.data : {};

  if (adapter === "paystack" && payload.status === true) {
    return {
      checkoutUrl: typeof data.authorization_url === "string" ? data.authorization_url : null,
      checkoutId: typeof data.reference === "string" ? data.reference : fallbackReference,
    };
  }
  if (adapter === "stripe") {
    return {
      checkoutUrl: typeof payload.url === "string" ? payload.url : null,
      checkoutId: typeof payload.id === "string" ? payload.id : null,
    };
  }
  if (adapter === "flutterwave" && payload.status === "success") {
    return {
      checkoutUrl: typeof data.link === "string" ? data.link : null,
      checkoutId: data.id === undefined || data.id === null ? null : String(data.id),
    };
  }
  if (adapter === "generic" && payload.authorized === true) {
    return {
      checkoutUrl: typeof payload.checkout_url === "string" ? payload.checkout_url : null,
      checkoutId: typeof payload.provider_checkout_id === "string" ? payload.provider_checkout_id : null,
    };
  }
  return { checkoutUrl: null, checkoutId: null };
}

export function isPaymentCheckoutAdapterKey(value: unknown): value is PaymentCheckoutAdapterKey {
  return typeof value === "string" && ["paystack", "stripe", "flutterwave", "generic"].includes(value.trim().toLowerCase());
}
