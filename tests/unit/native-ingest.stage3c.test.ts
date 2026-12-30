import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { readFile } from "node:fs/promises";
import {
  BrowserWebRtcIngestAdapter, RtmpIngestAdapter, WhipIngestAdapter,
  createSupabaseStreamKeyStore, issueStreamKey, resolveNativeIngestEndpoints, revokeStreamKey, verifyStreamKey,
  type IngestKeyDatabase, type StreamKeyRecord, type StreamKeyStore,
} from "../../src/server/live/native-ingest.js";

const ready = { enabled: true, readiness_state: "ready" as const, endpoints: { signaling: "/media/signal", whip: "/media/whip", rtmp: "rtmp://ingest.internal/live", rtmps: "rtmps://ingest.internal/live" } };
const pair = generateKeyPairSync("ed25519");
const privateKeyPkcs8 = pair.privateKey.export({ format: "der", type: "pkcs8" }).toString("base64");
const base = { config: ready, activeOrigin: "https://creator.example", sessionId: "session-1", roomId: "room-1", subjectId: "creator-1", privateKeyPkcs8, keyId: "media-key-1", streamKey: "dg_rotatable_test_key" };

class MemoryStore implements StreamKeyStore {
  records = new Map<string, StreamKeyRecord>();
  async insert(record: StreamKeyRecord) { this.records.set(record.id, record); }
  async findByHash(hash: string) { return [...this.records.values()].find(record => record.keyHash === hash) ?? null; }
  async revoke(id: string, revokedAt: string) { const record = this.records.get(id); if (record) this.records.set(id, { ...record, revokedAt }); }
}

test("runtime endpoints resolve from configured values and active origin, without baked hostnames", () => {
  const endpoints = resolveNativeIngestEndpoints(ready, "https://creator.example");
  assert.equal(endpoints.signaling, "https://creator.example/media/signal");
  assert.equal(endpoints.whip, "https://creator.example/media/whip");
  assert.equal(endpoints.rtmp, "rtmp://ingest.internal/live");
  assert.equal(endpoints.rtmps, "rtmps://ingest.internal/live");
});
test("all three ingest adapters produce protocol-specific targets with short-lived EdDSA grants", async () => {
  const [browser, whip, rtmp, rtmps] = await Promise.all([
    new BrowserWebRtcIngestAdapter().prepare(base), new WhipIngestAdapter().prepare(base),
    new RtmpIngestAdapter("rtmp").prepare(base), new RtmpIngestAdapter("rtmps").prepare(base),
  ]);
  assert.equal(browser.protocol, "browser_webrtc"); assert.equal(browser.endpoint, "https://creator.example/media/signal");
  assert.equal(whip.protocol, "whip"); assert.equal(whip.endpoint, "https://creator.example/media/whip");
  assert.equal(rtmp.endpoint, "rtmp://ingest.internal/live"); assert.equal(rtmps.endpoint, "rtmps://ingest.internal/live");
  assert.equal(rtmp.streamKey, base.streamKey); assert.equal(rtmps.streamKey, base.streamKey);
  for (const target of [browser, whip]) {
    assert.equal(target.streamKey?.split(".").length, 3);
    assert.ok(Date.parse(target.expiresAt!) > Date.now());
  }
  await assert.rejects(() => new RtmpIngestAdapter().prepare({ ...base, streamKey: undefined }), /rotatable, persisted stream key/);
});
test("ingest stays blocked unless native engine is explicitly enabled and ready", async () => {
  await assert.rejects(() => new WhipIngestAdapter().prepare({ ...base, config: { ...ready, enabled: false } }), /disabled or not ready/);
  await assert.rejects(() => new BrowserWebRtcIngestAdapter().prepare({ ...base, config: { ...ready, readiness_state: "not_ready" } }), /disabled or not ready/);
});
test("stream keys are random, stored only as SHA-256 hashes, and verified without plaintext persistence", async () => {
  const store = new MemoryStore(); const issued = await issueStreamKey(store, "session-1");
  const record = store.records.get(issued.id)!;
  assert.notEqual(record.keyHash, issued.streamKey); assert.match(record.keyHash, /^[a-f0-9]{64}$/);
  assert.equal(await verifyStreamKey(store, issued.streamKey), record);
  assert.equal(await verifyStreamKey(store, "wrong-key"), null);
});
test("stream-key revocation is persisted before durable takedown is invoked", async () => {
  const store = new MemoryStore(); const issued = await issueStreamKey(store, "session-1"); let called = false;
  await revokeStreamKey({ store, id: issued.id, sessionId: "session-1", actorId: "admin-1", runDurableTakedown: async input => { called = true; assert.equal(input.sessionId, "session-1"); assert.equal(input.reason, "ingest_stream_key_revoked"); assert.ok(store.records.get(issued.id)?.revokedAt); } });
  assert.ok(called); assert.equal(await verifyStreamKey(store, issued.streamKey), null);
});


test("Supabase stream-key adapter maps the hashed credential contract to the backing table", async () => {
  const calls: Array<{ method: string; value?: unknown; column?: string; columns?: string }> = [];
  const row = {
    id: "key-1", session_id: "session-1", key_hash: "a".repeat(64),
    revoked_at: null, created_at: "2026-12-30T18:00:00.000Z",
  };
  const query = {
    async insert(value: Record<string, unknown>) { calls.push({ method: "insert", value }); return { error: null }; },
    select(columns: string) { calls.push({ method: "select", columns }); return this; },
    eq(column: string, value: string) { calls.push({ method: "eq", column, value }); return this; },
    async maybeSingle() { return { data: row, error: null }; },
    update(value: Record<string, unknown>) { calls.push({ method: "update", value }); return this; },
    then<TResult1 = { error: { message: string } | null }, TResult2 = never>(
      onfulfilled?: ((value: { error: { message: string } | null }) => TResult1 | PromiseLike<TResult1>) | null,
      onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
    ) { return Promise.resolve({ error: null }).then(onfulfilled, onrejected); },
  };
  const db = {
    from(table: "live_ingest_stream_keys") { calls.push({ method: "from", value: table }); return query; },
  } as unknown as IngestKeyDatabase;
  const store = createSupabaseStreamKeyStore(db);
  const record: StreamKeyRecord = {
    id: "key-1", sessionId: "session-1", keyHash: "a".repeat(64),
    revokedAt: null, createdAt: "2026-12-30T18:00:00.000Z",
  };

  await store.insert(record);
  assert.deepEqual(calls.slice(0, 2), [
    { method: "from", value: "live_ingest_stream_keys" },
    { method: "insert", value: { id: record.id, session_id: record.sessionId, key_hash: record.keyHash, revoked_at: null, created_at: record.createdAt } },
  ]);
  assert.equal(JSON.stringify(calls).includes("dg_raw_stream_key"), false);

  assert.deepEqual(await store.findByHash(record.keyHash), record);
  await store.revoke(record.id, "2026-12-30T18:05:00.000Z");
  assert.ok(calls.some(call => call.method === "select" && call.columns === "id,session_id,key_hash,revoked_at,created_at"));
  assert.ok(calls.some(call => call.method === "update" && JSON.stringify(call.value) === JSON.stringify({ revoked_at: "2026-12-30T18:05:00.000Z" })));
  assert.ok(calls.some(call => call.method === "eq" && call.column === "key_hash" && call.value === record.keyHash));
  assert.ok(calls.some(call => call.method === "eq" && call.column === "id" && call.value === record.id));
});

test("stream-key migration enforces server-only hash storage and session lifecycle", async () => {
  const migration = await readFile("supabase/migrations/20261230180002_live_ingest_stream_keys.sql", "utf8");
  assert.match(migration, /create table public\.live_ingest_stream_keys/);
  assert.match(migration, /session_id uuid not null[\s\S]*references public\.live_broadcast_sessions\(id\) on delete cascade/);
  assert.match(migration, /key_hash text not null[\s\S]*check \(key_hash ~ '\^\[0-9a-f\]\{64\}\$'\)/);
  assert.match(migration, /unique \(key_hash\)/);
  assert.match(migration, /alter table public\.live_ingest_stream_keys enable row level security/);
  assert.match(migration, /revoke all on table public\.live_ingest_stream_keys from public, anon, authenticated, service_role/);
  assert.match(migration, /grant select, insert, update on table public\.live_ingest_stream_keys to service_role/);
  assert.doesNotMatch(migration, /create policy/i);
  assert.doesNotMatch(migration, /grant [^;]+ to (?:anon|authenticated)/i);
});
