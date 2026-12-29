/** Stage 3C: provider-neutral ingest contracts and credential lifecycle. */
export type IngestProtocol = "browser_webrtc" | "whip" | "rtmp" | "rtmps";
export type NativeIngestRuntimeConfig = {
  enabled?: boolean;
  readiness_state?: "not_ready" | "ready" | "degraded" | "disabled";
  endpoints?: {
    signaling?: string;
    whip?: string;
    rtmp?: string;
    rtmps?: string;
  };
  token_ttl_seconds?: number;
};
export type IngestTarget = { protocol: IngestProtocol; endpoint: string; signalingUrl?: string; streamKey?: string; expiresAt?: string };

const encoder = new TextEncoder();
const decodeBase64 = (value: string): Uint8Array => Uint8Array.from(atob(value.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g, "")), c => c.charCodeAt(0));
const asArrayBuffer = (bytes: Uint8Array): ArrayBuffer => { const copy = new Uint8Array(bytes.byteLength); copy.set(bytes); return copy.buffer; };
const base64Url = (bytes: Uint8Array): string => btoa(String.fromCharCode(...bytes)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");

function resolveEndpoint(value: string | undefined, activeOrigin: string, path: string, allowedProtocols: string[] = ["https:"]): string {
  const base = new URL(activeOrigin);
  if (base.protocol !== "https:" && base.hostname !== "localhost" && base.hostname !== "127.0.0.1") throw new Error("Ingest origin must use HTTPS.");
  const resolved = value ? new URL(value, base) : new URL(base.toString());
  if (!value) { resolved.protocol = allowedProtocols[0]; resolved.pathname = path; }
  if (!allowedProtocols.includes(resolved.protocol) && !(resolved.protocol === "http:" && (resolved.hostname === "localhost" || resolved.hostname === "127.0.0.1"))) throw new Error("Ingest endpoint protocol is not allowed.");
  return resolved.toString();
}

export function resolveNativeIngestEndpoints(config: NativeIngestRuntimeConfig, activeOrigin: string) {
  return {
    signaling: resolveEndpoint(config.endpoints?.signaling, activeOrigin, "/api/live/signaling"),
    whip: resolveEndpoint(config.endpoints?.whip, activeOrigin, "/api/live/ingest/whip"),
    rtmp: resolveEndpoint(config.endpoints?.rtmp, activeOrigin, "/live/ingest", ["rtmp:"]),
    rtmps: resolveEndpoint(config.endpoints?.rtmps, activeOrigin, "/live/ingest-secure", ["rtmps:"]),
  };
}

export async function issueScopedIngestJwt(input: {
  subject: string; sessionId: string; roomId: string; scope: "ingest:publish" | "ingest:whip" | "ingest:webrtc";
  privateKeyPkcs8: string; keyId: string; ttlSeconds?: number; nowSeconds?: number;
}): Promise<{ token: string; jti: string; expiresAt: number }> {
  if (!input.subject || !input.sessionId || !input.roomId || !input.keyId) throw new Error("Scoped ingest JWT claims are incomplete.");
  const now = input.nowSeconds ?? Math.floor(Date.now() / 1000);
  const ttl = Math.min(Math.max(input.ttlSeconds ?? 300, 30), 900);
  const jti = crypto.randomUUID();
  const header = base64Url(encoder.encode(JSON.stringify({ alg: "EdDSA", typ: "JWT", kid: input.keyId })));
  const payload = base64Url(encoder.encode(JSON.stringify({ iss: "degame-native", sub: input.subject, aud: "degame-media-ingest", sid: input.sessionId, room: input.roomId, scope: input.scope, jti, iat: now, nbf: now, exp: now + ttl })));
  const signingInput = `${header}.${payload}`;
  const key = await crypto.subtle.importKey("pkcs8", asArrayBuffer(decodeBase64(input.privateKeyPkcs8)), { name: "Ed25519" }, false, ["sign"]);
  const signature = new Uint8Array(await crypto.subtle.sign("Ed25519", key, asArrayBuffer(encoder.encode(signingInput))));
  return { token: `${signingInput}.${base64Url(signature)}`, jti, expiresAt: now + ttl };
}

export interface StreamKeyRecord { id: string; sessionId: string; keyHash: string; revokedAt: string | null; createdAt: string; }
export interface StreamKeyStore {
  insert(record: StreamKeyRecord): Promise<void>;
  findByHash(keyHash: string): Promise<StreamKeyRecord | null>;
  revoke(id: string, revokedAt: string): Promise<void>;
}
export type DurableTakedown = (input: { sessionId: string; reason: string; actorId: string }) => Promise<unknown>;

async function sha256Hex(value: string): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value)));
  return [...digest].map(byte => byte.toString(16).padStart(2, "0")).join("");
}
export async function issueStreamKey(store: StreamKeyStore, sessionId: string): Promise<{ id: string; streamKey: string }> {
  if (!sessionId) throw new Error("A live session is required to issue a stream key.");
  const raw = `dg_${base64Url(crypto.getRandomValues(new Uint8Array(32)))}`;
  const id = crypto.randomUUID();
  await store.insert({ id, sessionId, keyHash: await sha256Hex(raw), revokedAt: null, createdAt: new Date().toISOString() });
  return { id, streamKey: raw };
}
export async function verifyStreamKey(store: StreamKeyStore, raw: string): Promise<StreamKeyRecord | null> {
  if (!raw || raw.length > 256) return null;
  const record = await store.findByHash(await sha256Hex(raw));
  return record && !record.revokedAt ? record : null;
}
export async function revokeStreamKey(input: {
  store: StreamKeyStore; id: string; sessionId: string; actorId: string; runDurableTakedown: DurableTakedown;
}): Promise<void> {
  if (!input.id || !input.sessionId || !input.actorId) throw new Error("Stream-key revocation context is incomplete.");
  await input.store.revoke(input.id, new Date().toISOString());
  await input.runDurableTakedown({ sessionId: input.sessionId, reason: "ingest_stream_key_revoked", actorId: input.actorId });
}

export interface NativeIngestAdapter {
  readonly protocol: IngestProtocol;
  prepare(input: { config: NativeIngestRuntimeConfig; activeOrigin: string; sessionId: string; roomId: string; subjectId: string; privateKeyPkcs8: string; keyId: string; streamKey?: string }): Promise<IngestTarget>;
}
function assertReady(config: NativeIngestRuntimeConfig) {
  if (config.enabled !== true || config.readiness_state !== "ready") throw new Error("Native ingest is disabled or not ready.");
}
export class BrowserWebRtcIngestAdapter implements NativeIngestAdapter {
  readonly protocol = "browser_webrtc" as const;
  async prepare(input: Parameters<NativeIngestAdapter["prepare"]>[0]): Promise<IngestTarget> {
    assertReady(input.config);
    const endpoints = resolveNativeIngestEndpoints(input.config, input.activeOrigin);
    const grant = await issueScopedIngestJwt({ subject: input.subjectId, sessionId: input.sessionId, roomId: input.roomId, scope: "ingest:webrtc", privateKeyPkcs8: input.privateKeyPkcs8, keyId: input.keyId, ttlSeconds: input.config.token_ttl_seconds });
    return { protocol: this.protocol, endpoint: endpoints.signaling, signalingUrl: endpoints.signaling, streamKey: grant.token, expiresAt: new Date(grant.expiresAt * 1000).toISOString() };
  }
}
export class WhipIngestAdapter implements NativeIngestAdapter {
  readonly protocol = "whip" as const;
  async prepare(input: Parameters<NativeIngestAdapter["prepare"]>[0]): Promise<IngestTarget> {
    assertReady(input.config);
    const endpoints = resolveNativeIngestEndpoints(input.config, input.activeOrigin);
    const grant = await issueScopedIngestJwt({ subject: input.subjectId, sessionId: input.sessionId, roomId: input.roomId, scope: "ingest:whip", privateKeyPkcs8: input.privateKeyPkcs8, keyId: input.keyId, ttlSeconds: input.config.token_ttl_seconds });
    return { protocol: this.protocol, endpoint: endpoints.whip, streamKey: grant.token, expiresAt: new Date(grant.expiresAt * 1000).toISOString() };
  }
}
export class RtmpIngestAdapter implements NativeIngestAdapter {
  readonly protocol: "rtmp" | "rtmps";
  constructor(protocol: "rtmp" | "rtmps" = "rtmps") { this.protocol = protocol; }
  async prepare(input: Parameters<NativeIngestAdapter["prepare"]>[0]): Promise<IngestTarget> {
    assertReady(input.config);
    const endpoints = resolveNativeIngestEndpoints(input.config, input.activeOrigin);
    if (!input.streamKey) throw new Error("A rotatable, persisted stream key is required for RTMP ingest.");
    return { protocol: this.protocol, endpoint: endpoints[this.protocol], streamKey: input.streamKey };
  }
}

/** Supabase persistence adapter. The backing table is intentionally not created/applied in this no-DDL phase. */
type IngestKeyQuery = {
  insert(values: Record<string, unknown>): Promise<{ error: { message: string } | null }>;
  select(columns: string): IngestKeyQuery;
  eq(column: string, value: string): IngestKeyQuery;
  maybeSingle(): Promise<{ data: Record<string, unknown> | null; error: { message: string } | null }>;
  update(values: Record<string, unknown>): IngestKeyQuery;
  then<TResult1 = { error: { message: string } | null }, TResult2 = never>(onfulfilled?: ((value: { error: { message: string } | null }) => TResult1 | PromiseLike<TResult1>) | null, onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null): PromiseLike<TResult1 | TResult2>;
};
export type IngestKeyDatabase = { from(table: "live_ingest_stream_keys"): IngestKeyQuery };
export function createSupabaseStreamKeyStore(db: IngestKeyDatabase): StreamKeyStore {
  return {
    async insert(record) {
      const { error } = await db.from("live_ingest_stream_keys").insert({ id: record.id, session_id: record.sessionId, key_hash: record.keyHash, revoked_at: record.revokedAt, created_at: record.createdAt });
      if (error) throw new Error(`Unable to persist ingest key: ${error.message}`);
    },
    async findByHash(keyHash) {
      const { data, error } = await db.from("live_ingest_stream_keys").select("id,session_id,key_hash,revoked_at,created_at").eq("key_hash", keyHash).maybeSingle();
      if (error) throw new Error(`Unable to verify ingest key: ${error.message}`);
      if (!data) return null;
      return { id: String(data.id), sessionId: String(data.session_id), keyHash: String(data.key_hash), revokedAt: data.revoked_at ? String(data.revoked_at) : null, createdAt: String(data.created_at) };
    },
    async revoke(id, revokedAt) {
      const { error } = await db.from("live_ingest_stream_keys").update({ revoked_at: revokedAt }).eq("id", id);
      if (error) throw new Error(`Unable to revoke ingest key: ${error.message}`);
    },
  };
}
