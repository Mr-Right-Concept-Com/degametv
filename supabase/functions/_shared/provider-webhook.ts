export type ProviderWebhookSignatureConfig = {
  scheme: "svix" | "hmac-sha256";
  signature_header?: string;
  timestamp_header?: string;
  id_header?: string;
  tolerance_seconds?: number;
  encoding?: "base64" | "hex";
  prefix?: string;
};

export type ProviderWebhookConfig = {
  signature: ProviderWebhookSignatureConfig;
  event_id_path?: string;
  event_type_path?: string;
  occurred_at_path?: string;
};

export type VerifiedProviderWebhook = {
  eventId: string | null;
  timestamp: string | null;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

export function isProviderWebhookConfig(value: unknown): value is ProviderWebhookConfig {
  if (!isRecord(value) || !isRecord(value.signature)) return false;
  const signature = value.signature;
  if (signature.scheme !== "svix" && signature.scheme !== "hmac-sha256") return false;
  if (signature.scheme === "hmac-sha256" &&
    (typeof signature.signature_header !== "string" || typeof value.event_id_path !== "string")) return false;
  if (typeof value.event_type_path !== "string") return false;
  for (const key of ["signature_header", "timestamp_header", "id_header"] as const) {
    const candidate = signature[key];
    if (candidate !== undefined && (typeof candidate !== "string" || !/^[A-Za-z0-9-]{1,100}$/.test(candidate))) return false;
  }
  if (signature.tolerance_seconds !== undefined &&
    (typeof signature.tolerance_seconds !== "number" || !Number.isInteger(signature.tolerance_seconds) ||
      signature.tolerance_seconds < 30 || signature.tolerance_seconds > 3600)) return false;
  if (signature.encoding !== undefined && signature.encoding !== "base64" && signature.encoding !== "hex") return false;
  if (signature.prefix !== undefined && (typeof signature.prefix !== "string" || signature.prefix.length > 32 || /[\r\n]/.test(signature.prefix))) return false;
  for (const key of ["event_id_path", "event_type_path", "occurred_at_path"] as const) {
    const candidate = value[key];
    if (candidate !== undefined && (typeof candidate !== "string" || candidate.length > 160 ||
      !/^[A-Za-z0-9_.-]+$/.test(candidate))) return false;
  }
  return true;
}

export function readProviderWebhookPath(payload: unknown, path: string | undefined): unknown {
  if (!path) return undefined;
  let value: unknown = payload;
  for (const segment of path.split(".")) {
    if (Array.isArray(value) && /^\d+$/.test(segment)) value = value[Number(segment)];
    else if (isRecord(value)) value = value[segment];
    else return undefined;
  }
  return value;
}

function decodeBase64(value: string): Uint8Array | null {
  try {
    const binary = atob(value);
    return Uint8Array.from(binary, character => character.charCodeAt(0));
  } catch {
    return null;
  }
}

function decodeHex(value: string): Uint8Array | null {
  const normalized = value.trim();
  if (!/^(?:[a-f0-9]{2})+$/i.test(normalized)) return null;
  return Uint8Array.from(normalized.match(/.{2}/g) ?? [], pair => Number.parseInt(pair, 16));
}

function constantTimeEqual(left: Uint8Array, right: Uint8Array): boolean {
  if (left.length !== right.length || left.length === 0) return false;
  let mismatch = 0;
  for (let index = 0; index < left.length; index += 1) mismatch |= left[index] ^ right[index];
  return mismatch === 0;
}

async function sign(secret: Uint8Array, message: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", new Uint8Array(secret).buffer as ArrayBuffer, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message)));
}

function decodeSecret(secret: string, scheme: ProviderWebhookSignatureConfig["scheme"]): Uint8Array | null {
  if (scheme === "svix") {
    if (!secret.startsWith("whsec_")) return null;
    return decodeBase64(secret.slice("whsec_".length));
  }
  return secret.length > 0 ? new TextEncoder().encode(secret) : null;
}

export async function verifyProviderWebhookSignature(input: {
  rawBody: string;
  headers: Headers;
  secret: string;
  config: ProviderWebhookSignatureConfig;
  nowSeconds?: number;
}): Promise<VerifiedProviderWebhook | null> {
  const { rawBody, headers, secret, config } = input;
  const secretBytes = decodeSecret(secret, config.scheme);
  if (!secretBytes?.length) return null;

  const signatureHeader = config.signature_header ?? (config.scheme === "svix" ? "svix-signature" : "");
  const signatureValue = headers.get(signatureHeader);
  if (!signatureValue) return null;

  const timestampHeader = config.timestamp_header ?? (config.scheme === "svix" ? "svix-timestamp" : undefined);
  const timestamp = timestampHeader ? headers.get(timestampHeader) : null;
  const tolerance = config.tolerance_seconds ?? 300;
  if (timestampHeader) {
    if (!timestamp || !/^\d{1,12}$/.test(timestamp)) return null;
    const now = input.nowSeconds ?? Math.floor(Date.now() / 1000);
    if (Math.abs(now - Number(timestamp)) > tolerance) return null;
  }

  const idHeader = config.id_header ?? (config.scheme === "svix" ? "svix-id" : undefined);
  const eventId = idHeader ? headers.get(idHeader) : null;
  if (config.scheme === "svix" && (!eventId || eventId.length > 255 || /[\r\n]/.test(eventId))) return null;

  const signedContent = config.scheme === "svix"
    ? `${eventId}.${timestamp}.${rawBody}`
    : timestamp ? `${timestamp}.${rawBody}` : rawBody;
  const expected = await sign(secretBytes, signedContent);
  const tokens = signatureValue.trim().split(/\s+/).filter(Boolean);
  const candidates = config.scheme === "svix"
    ? tokens.filter(token => token.startsWith("v1,")).map(token => token.slice(3))
    : [signatureValue.startsWith(config.prefix ?? "") ? signatureValue.slice((config.prefix ?? "").length) : signatureValue];

  const encoding = config.encoding ?? (config.scheme === "svix" ? "base64" : "hex");
  const verified = candidates.some(candidate => {
    const actual = encoding === "base64" ? decodeBase64(candidate) : decodeHex(candidate);
    return actual !== null && constantTimeEqual(expected, actual);
  });
  return verified ? { eventId, timestamp } : null;
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

export function normalizeProviderWebhookEvent(payload: unknown, config: ProviderWebhookConfig, verified: VerifiedProviderWebhook) {
  const rawEventId = verified.eventId ?? readProviderWebhookPath(payload, config.event_id_path);
  const rawEventType = readProviderWebhookPath(payload, config.event_type_path);
  const rawOccurredAt = readProviderWebhookPath(payload, config.occurred_at_path);
  const eventId = typeof rawEventId === "string" || typeof rawEventId === "number" ? String(rawEventId).trim() : "";
  const eventType = typeof rawEventType === "string" ? rawEventType.trim() : "";
  const occurredAt = typeof rawOccurredAt === "string" ? rawOccurredAt : null;
  if (!eventId || eventId.length > 255 || /[\r\n]/.test(eventId) ||
    !eventType || eventType.length > 200 || /[\r\n]/.test(eventType)) return null;
  return {
    eventId,
    eventType,
    occurredAt: occurredAt && Number.isFinite(Date.parse(occurredAt)) ? new Date(occurredAt).toISOString() : null,
  };
}
