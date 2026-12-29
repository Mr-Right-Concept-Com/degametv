import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import {
  BrowserWebRtcIngestAdapter, RtmpIngestAdapter, WhipIngestAdapter,
  issueStreamKey, resolveNativeIngestEndpoints, revokeStreamKey, verifyStreamKey,
  type StreamKeyRecord, type StreamKeyStore,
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
