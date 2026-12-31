import type {
  LiveParticipantId,
  LiveRoomId,
  LiveSessionDescriptor,
  LiveSessionId,
  RelayCredentialPort,
  SfuControlPort,
  SignalingTokenPort,
} from "../../lib/live/ports.js";

export type NativeMediaFetch = (input: string | URL, init?: RequestInit) => Promise<Response>;

const encoder = new TextEncoder();

function bytesToBinary(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return binary;
}

function base64Url(bytes: Uint8Array): string {
  return btoa(bytesToBinary(bytes)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function base64(bytes: Uint8Array): string {
  return btoa(bytesToBinary(bytes));
}

function pemToBytes(pem: string): Uint8Array {
  const body = pem.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----/g, "").replace(/\s/g, "");
  const binary = atob(body);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

async function signControlRequest(
  body: string,
  secret: string,
  method: "GET" | "POST",
  path: string,
): Promise<{ timestamp: string; nonce: string; signature: string }> {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const nonce = crypto.randomUUID();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const canonical = timestamp + "." + nonce + "." + method + "." + path + "." + body;
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(canonical)));
  return { timestamp, nonce, signature: base64Url(signature) };
}

async function issueEdDsaGrant(
  input: {
    subjectId: string;
    role: "publisher" | "subscriber" | "guest";
    roomId: string;
    sessionId: string;
    ttlSeconds: number;
  },
  privateKeyPem: string,
): Promise<{ token: string; jti: string; expiresAt: string }> {
  if (!input.subjectId || !input.roomId || !input.sessionId) throw new Error("Signaling grant identity is incomplete.");
  if (!Number.isInteger(input.ttlSeconds) || input.ttlSeconds < 60 || input.ttlSeconds > 120) {
    throw new Error("Signaling token TTL must be between 60 and 120 seconds.");
  }
  const now = Math.floor(Date.now() / 1000);
  const claims = {
    iss: "degame-control",
    aud: "degame-native-media",
    sub: input.subjectId,
    role: input.role,
    room_id: input.roomId,
    session_id: input.sessionId,
    jti: crypto.randomUUID(),
    iat: now,
    exp: now + input.ttlSeconds,
  };
  const header = base64Url(encoder.encode(JSON.stringify({ alg: "EdDSA", typ: "JWT" })));
  const payload = base64Url(encoder.encode(JSON.stringify(claims)));
  const signingInput = header + "." + payload;
  const der = pemToBytes(privateKeyPem);
  const keyData = new ArrayBuffer(der.byteLength);
  new Uint8Array(keyData).set(der);
  const key = await crypto.subtle.importKey(
    "pkcs8",
    keyData,
    { name: "Ed25519" },
    false,
    ["sign"],
  );
  const signature = new Uint8Array(await crypto.subtle.sign(
    { name: "Ed25519" },
    key,
    encoder.encode(signingInput),
  ));
  return {
    token: signingInput + "." + base64Url(signature),
    jti: claims.jti,
    expiresAt: new Date(claims.exp * 1000).toISOString(),
  };
}

export interface NativeSfuControlOptions {
  baseUrl: string;
  controlSecret: string;
  fetcher?: NativeMediaFetch;
}

export class NativeSfuControlAdapter implements SfuControlPort {
  private readonly baseUrl: URL;
  private readonly fetcher: NativeMediaFetch;

  constructor(private readonly options: NativeSfuControlOptions) {
    this.baseUrl = new URL(options.baseUrl);
    if (this.baseUrl.protocol !== "https:" && this.baseUrl.hostname !== "localhost" && this.baseUrl.hostname !== "127.0.0.1") {
      throw new Error("Native media control URL must use HTTPS outside local development.");
    }
    if (options.controlSecret.length < 32) throw new Error("Native media control secret is not configured.");
    this.fetcher = options.fetcher ?? fetch;
  }

  async createRoom(input: {
    session: LiveSessionDescriptor;
    maxPublishers: number;
    privateRoom: boolean;
  }): Promise<{ roomId: LiveRoomId }> {
    const result = await this.request<{ roomId: string }>("/v1/rooms", "POST", input);
    if (result.roomId !== input.session.roomId) throw new Error("Native SFU returned an unexpected room identity.");
    return { roomId: result.roomId as LiveRoomId };
  }

  async attestRoom(input: {
    roomId: LiveRoomId;
    sessionId: LiveSessionId;
  }): Promise<{ claims: Record<string, unknown>; signature: string }> {
    return this.request<{ claims: Record<string, unknown>; signature: string }>(
      "/v1/attestation",
      "POST",
      { roomId: input.roomId, sessionId: input.sessionId },
    );
  }

  async removeParticipant(input: {
    roomId: LiveRoomId;
    participantId: LiveParticipantId;
    reason?: string;
  }): Promise<void> {
    await this.request(
      "/v1/rooms/" + encodeURIComponent(input.roomId) + "/participants/" + encodeURIComponent(input.participantId) + "/remove",
      "POST",
      { reason: input.reason ?? "admin_removed" },
    );
  }

  async closeRoom(input: {
    roomId: LiveRoomId;
    reason: "creator_ended" | "session_expired" | "entitlement_revoked" | "moderation";
  }): Promise<void> {
    await this.request("/v1/rooms/" + encodeURIComponent(input.roomId) + "/close", "POST", { reason: input.reason });
  }

  async getRoomHealth(input: { roomId: LiveRoomId }): Promise<{
    connectedPublishers: number;
    connectedSubscribers: number;
    packetLossRatio: number;
    jitterMs: number;
    outboundBitrateBps: number;
  }> {
    return this.request<{
      connectedPublishers: number;
      connectedSubscribers: number;
      packetLossRatio: number;
      jitterMs: number;
      outboundBitrateBps: number;
    }>("/v1/rooms/" + encodeURIComponent(input.roomId) + "/health", "GET");
  }

  private async request<T>(path: string, method: "GET" | "POST", value?: unknown): Promise<T> {
    const body = value === undefined ? "" : JSON.stringify(value);
    const signature = await signControlRequest(body, this.options.controlSecret, method, path);
    const response = await this.fetcher(new URL(path, this.baseUrl), {
      method,
      headers: {
        "content-type": "application/json",
        "x-degame-timestamp": signature.timestamp,
        "x-degame-nonce": signature.nonce,
        "x-degame-signature": signature.signature,
      },
      ...(method === "POST" ? { body } : {}),
      cache: "no-store",
    });
    const result = await response.json().catch(() => ({})) as T;
    if (!response.ok) {
      throw new Error("Native media control request failed with status " + response.status + ".");
    }
    return result;
  }
}

export type SignalingAuthorization = (input: {
  subjectId: string;
  role: "publisher" | "subscriber" | "guest";
  roomId: string;
  sessionId: string;
}) => Promise<boolean>;

export type SignalingTokenAudit = (input: {
  subjectId: string;
  role: "publisher" | "subscriber" | "guest";
  roomId: string;
  sessionId: string;
  jti: string;
  expiresAt: string;
}) => Promise<void>;

export interface UserScopedSupabaseLiveClient {
  auth: {
    getUser(): Promise<{
      data: { user: { id: string } | null };
      error: unknown;
    }>;
  };
  rpc(
    functionName: string,
    args: Record<string, unknown>,
  ): Promise<{ data: unknown; error: unknown }>;
}

export function createSupabaseNativeSignalingCallbacks(client: UserScopedSupabaseLiveClient): {
  authorize: SignalingAuthorization;
  audit: SignalingTokenAudit;
} {
  const authorize: SignalingAuthorization = async (input) => {
    const user = await client.auth.getUser();
    if (user.error || user.data.user?.id !== input.subjectId) return false;
    const result = await client.rpc("live_authorize_signaling", {
      p_session_id: input.sessionId,
      p_participant_role: input.role,
    });
    if (result.error || !result.data || typeof result.data !== "object") return false;
    const session = result.data as Record<string, unknown>;
    return session.session_id === input.sessionId && session.room_id === input.roomId;
  };
  const audit: SignalingTokenAudit = async (input) => {
    const user = await client.auth.getUser();
    if (user.error || user.data.user?.id !== input.subjectId) {
      throw new Error("Signaling token subject no longer matches the authenticated user.");
    }
    const result = await client.rpc("live_audit_signaling_token", {
      p_session_id: input.sessionId,
      p_subject_id: input.subjectId,
      p_role: input.role,
      p_room_id: input.roomId,
      p_jti: input.jti,
      p_expires: input.expiresAt,
    });
    if (result.error) throw new Error("Unable to persist the live signaling token audit record.");
  };
  return { authorize, audit };
}

export type RelayAuthorization = (input: {
  sessionId: LiveSessionId;
  participantId: LiveParticipantId;
  role: "publisher" | "subscriber" | "guest";
}) => Promise<boolean>;

export function createSupabaseRelayAuthorization(client: UserScopedSupabaseLiveClient): RelayAuthorization {
  return async (input) => {
    const user = await client.auth.getUser();
    if (user.error || user.data.user?.id !== input.participantId) return false;
    const result = await client.rpc("live_authorize_signaling", {
      p_session_id: input.sessionId,
      p_participant_role: input.role,
    });
    if (result.error || !result.data || typeof result.data !== "object") return false;
    return (result.data as Record<string, unknown>).session_id === input.sessionId;
  };
}

export class NativeSignalingTokenAdapter implements SignalingTokenPort {
  constructor(
    private readonly privateKeyPem: string,
    private readonly authorize: SignalingAuthorization,
    private readonly audit: SignalingTokenAudit,
  ) {
    if (!privateKeyPem.includes("BEGIN PRIVATE KEY")) throw new Error("Native signaling private key is not configured.");
  }

  async issue(input: {
    subjectId: string;
    role: "publisher" | "subscriber" | "guest";
    roomId: string;
    sessionId: string;
    ttlSeconds: number;
  }): Promise<{ token: string; jti: string; expiresAt: string }> {
    // Reject malformed grants before invoking authorization or signing dependencies.
    const identifiers = [input.subjectId, input.roomId, input.sessionId];
    if (identifiers.some((value) => typeof value !== "string" || !value.trim() || value.length > 256)) {
      throw new Error("Signaling grant identity is invalid.");
    }
    if (!["publisher", "subscriber", "guest"].includes(input.role)) {
      throw new Error("Signaling grant role is invalid.");
    }
    if (!Number.isInteger(input.ttlSeconds) || input.ttlSeconds < 60 || input.ttlSeconds > 120) {
      throw new Error("Signaling token TTL must be between 60 and 120 seconds.");
    }
    // The injected authorizer must call the existing live_authorize_signaling RPC
    // using the authoritative Supabase identity/session/entitlement context.
    if (!await this.authorize(input)) throw new Error("Live signaling authorization denied.");
    const grant = await issueEdDsaGrant(input, this.privateKeyPem);
    await this.audit({
      subjectId: input.subjectId,
      role: input.role,
      roomId: input.roomId,
      sessionId: input.sessionId,
      jti: grant.jti,
      expiresAt: grant.expiresAt,
    });
    return grant;
  }
}



export class NativeRelayCredentialAdapter implements RelayCredentialPort {
  private readonly urls: string[];

  constructor(
    private readonly sharedSecret: string,
    urls: string[],
    private readonly authorize: RelayAuthorization,
  ) {
    if (sharedSecret.length < 32) throw new Error("Native TURN shared secret must be at least 32 characters.");
    this.urls = urls.map((value) => value.trim()).filter(Boolean);
    if (!this.urls.length || this.urls.some((url) => !/^turns?:/i.test(url))) {
      throw new Error("Native TURN requires at least one turn: or turns: URL.");
    }
  }

  async issueCredentials(input: {
    sessionId: LiveSessionId;
    participantId: LiveParticipantId;
    role: "publisher" | "subscriber" | "guest";
    ttlSeconds: number;
  }): Promise<{ username: string; credential: string; urls: string[]; expiresAt: string }> {
    if (!Number.isInteger(input.ttlSeconds) || input.ttlSeconds < 60 || input.ttlSeconds > 3600) {
      throw new Error("TURN credential TTL must be between 60 and 3600 seconds.");
    }
    if (!await this.authorize(input)) throw new Error("TURN credential authorization denied.");
    const expiry = Math.floor(Date.now() / 1000) + input.ttlSeconds;
    const username = expiry + ":" + input.sessionId + ":" + input.participantId + ":" + crypto.randomUUID();
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(this.sharedSecret),
      { name: "HMAC", hash: "SHA-1" },
      false,
      ["sign"],
    );
    const signature = new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(username)));
    return {
      username,
      credential: base64(signature),
      urls: [...this.urls],
      expiresAt: new Date(expiry * 1000).toISOString(),
    };
  }
}
