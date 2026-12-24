export type EmailDeliveryAdapterKey = "sendgrid" | "postmark" | "resend" | "generic";

export type EmailDeliveryMessage = {
  to: string;
  subject: string;
  html: string;
  text?: string;
  idempotencyKey?: string;
};

export type EmailDeliveryRequest = {
  adapter: EmailDeliveryAdapterKey;
  headers: Record<string, string>;
  body: string;
};

export type EmailDeliveryResult = {
  providerMessageId: string | null;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

/** Read an administrator-configured response field without traversing prototypes. */
function readConfiguredResponseValue(payload: unknown, configuredPath: unknown): unknown {
  if (typeof configuredPath !== "string") return undefined;
  const path = configuredPath.trim();
  const parts = path.split(".");
  if (!path || path.startsWith(".") || path.endsWith(".")
    || parts.some(part => !/^[A-Za-z0-9_-]+$/.test(part)
      || ["__proto__", "prototype", "constructor"].includes(part.toLowerCase()))) return undefined;
  let current: unknown = payload;
  for (const part of parts) {
    if (!isRecord(current) || !Object.prototype.hasOwnProperty.call(current, part)) return undefined;
    current = current[part];
  }
  return current;
}

export function resolveEmailDeliveryAdapter(
  providerKey: string,
  settings: Record<string, unknown>,
): EmailDeliveryAdapterKey | null {
  const key = String(settings.adapter ?? providerKey).trim().toLowerCase();
  if (key === "sendgrid" || key === "postmark" || key === "resend" || key === "generic") return key;
  return null;
}

/** Translate DeGame's neutral email message into the selected adapter's wire format. */
export function buildEmailDeliveryRequest(
  providerKey: string,
  settings: Record<string, unknown>,
  credential: string,
  fromName: string,
  fromEmail: string,
  replyTo: string | null,
  message: EmailDeliveryMessage,
): EmailDeliveryRequest | null {
  const adapter = resolveEmailDeliveryAdapter(providerKey, settings);
  if (!adapter) return null;

  const from = fromName + " <" + fromEmail + ">";
  let payload: Record<string, unknown>;
  if (adapter === "sendgrid") {
    payload = {
      personalizations: [{ to: [{ email: message.to }] }],
      from: { email: fromEmail, name: fromName },
      ...(replyTo ? { reply_to: { email: replyTo } } : {}),
      subject: message.subject,
      content: [
        { type: "text/html", value: message.html },
        ...(message.text ? [{ type: "text/plain", value: message.text }] : []),
      ],
    };
  } else if (adapter === "postmark") {
    payload = {
      From: from,
      To: message.to,
      ...(replyTo ? { ReplyTo: replyTo } : {}),
      Subject: message.subject,
      HtmlBody: message.html,
      ...(message.text ? { TextBody: message.text } : {}),
    };
  } else if (adapter === "resend") {
    payload = {
      from,
      ...(replyTo ? { reply_to: replyTo } : {}),
      to: [message.to],
      subject: message.subject,
      html: message.html,
      ...(message.text ? { text: message.text } : {}),
    };
  } else {
    payload = {
      from: { name: fromName, email: fromEmail },
      ...(replyTo ? { reply_to: replyTo } : {}),
      to: [message.to],
      subject: message.subject,
      html: message.html,
      ...(message.text ? { text: message.text } : {}),
    };
  }

  const authHeader = typeof settings.credential_header === "string" ? settings.credential_header : "Authorization";
  const authPrefix = typeof settings.credential_prefix === "string" ? settings.credential_prefix : "Bearer ";
  // Provider settings are admin-configured but still untrusted input at the
  // HTTP boundary. Reject header injection rather than passing malformed
  // names, CR/LF prefixes, or empty credentials to fetch().
  if (!/^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/.test(authHeader)
    || /[\r\n]/.test(authPrefix)
    || !credential.trim()
    || /[\r\n]/.test(credential)) return null;
  return {
    adapter,
    headers: {
      [authHeader]: authPrefix + credential,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  };
}

/** Normalize delivery response identifiers without leaking provider response shapes to domain workflows. */
export function parseEmailDeliveryResponse(
  adapter: EmailDeliveryAdapterKey,
  payload: unknown,
  settings: Record<string, unknown> = {},
): EmailDeliveryResult {
  if (!isRecord(payload)) return { providerMessageId: null };
  const configuredId = adapter === "generic"
    ? readConfiguredResponseValue(payload, settings.message_id_path)
    : undefined;
  const id = configuredId ?? payload.id ?? payload.message_id ?? payload.MessageID;
  return { providerMessageId: typeof id === "string" && id.trim().length > 0 ? id : null };
}


/** Accept only an adapter-specific, explicit provider acknowledgement.
 * Generic providers must configure an exact response path/value; an arbitrary
 * HTTP 2xx JSON object is not evidence that a message was accepted.
 */
export function isEmailDeliveryAccepted(
  adapter: EmailDeliveryAdapterKey,
  payload: unknown,
  settings: Record<string, unknown>,
  httpStatus: number,
): boolean {
  if (httpStatus < 200 || httpStatus >= 300) return false;
  if (!isRecord(payload)) return adapter === "sendgrid" && httpStatus === 202;

  if (payload.error || payload.success === false || payload.accepted === false) return false;

  if (adapter === "sendgrid") {
    return httpStatus === 202 || payload.success === true || payload.accepted === true;
  }
  if (adapter === "resend") {
    return typeof payload.id === "string" && payload.id.trim().length > 0;
  }
  if (adapter === "postmark") {
    return payload.ErrorCode === 0 && typeof payload.MessageID === "string" && payload.MessageID.trim().length > 0;
  }

  const actual = readConfiguredResponseValue(payload, settings.acceptance_path);
  const expected = Object.prototype.hasOwnProperty.call(settings, "acceptance_value")
    ? settings.acceptance_value
    : true;
  return (typeof actual === "string" || typeof actual === "number" || typeof actual === "boolean")
    && actual === expected;
}

export function isEmailDeliveryAdapterKey(value: unknown): value is EmailDeliveryAdapterKey {
  return typeof value === "string" && ["sendgrid", "postmark", "resend", "generic"].includes(value.trim().toLowerCase());
}
