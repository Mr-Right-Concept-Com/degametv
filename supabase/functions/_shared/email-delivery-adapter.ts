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
  _adapter: EmailDeliveryAdapterKey,
  payload: unknown,
): EmailDeliveryResult {
  if (!isRecord(payload)) return { providerMessageId: null };
  const id = payload.id ?? payload.message_id ?? payload.MessageID;
  return { providerMessageId: typeof id === "string" ? id : null };
}

export function isEmailDeliveryAdapterKey(value: unknown): value is EmailDeliveryAdapterKey {
  return typeof value === "string" && ["sendgrid", "postmark", "resend", "generic"].includes(value.trim().toLowerCase());
}
