import test from "node:test";
import assert from "node:assert/strict";
import { LiveSignalClient, canActivatePublicBroadcast, parseLiveSignal, type LiveSignalClientOptions } from "../../src/lib/live/signaling";
import { getLiveReadinessDecision } from "../../src/lib/live/readiness";
const identity = { sessionId: "session-1", roomId: "room-1", peerId: "peer-1" };
const envelope = (type: string, payload: unknown = {}) => JSON.stringify({ version: 1, type, ...identity, sentAt: new Date().toISOString(), payload });
function fakeHarness() {
  const sent: string[] = []; const timers: { fn: () => void; delay: number; id: number }[] = [];
  let nextTimer = 0; let socket: { readyState: number; onopen: ((event: unknown) => void) | null; onmessage: ((event: { data: unknown }) => void) | null; onerror: ((event: unknown) => void) | null; onclose: ((event: unknown) => void) | null; send(data: string): void; close(): void } | null = null; let closeCount = 0; let peerCloseCount = 0; let restartCount = 0; let stoppedTracks = 0;
  const peer = { connectionState: "new", onconnectionstatechange: null, onicecandidate: null, restartIce() { restartCount++; },
    getStats: async () => new Map([["out", { type: "outbound-rtp", bytesSent: 128 }]]), getReceivers: () => [], getSenders: () => [],
    addIceCandidate: async () => {}, setRemoteDescription: async () => {}, createAnswer: async () => ({ type: "answer", sdp: "answer" }),
    setLocalDescription: async () => {}, close() { peerCloseCount++; } } as unknown as LiveSignalClientOptions["peerConnection"];
  const client = new LiveSignalClient({ url: "wss://media.example.invalid/ws/signal", token: "short.jwt.token", ...identity,
    peerConnection: peer, localTracks: [{ stop() { stoppedTracks++; } } as MediaStreamTrack],
    createSocket: (url, protocols) => { assert.equal(url, "wss://media.example.invalid/ws/signal"); assert.ok(protocols.includes("bearer.short.jwt.token"));
      socket = { readyState: 0, onopen: null, onmessage: null, onerror: null, onclose: null, send(data: string) { sent.push(data); }, close() { closeCount++; this.readyState = 3; } }; return socket; },
    setTimer: (fn, delay) => { const id = ++nextTimer; timers.push({ fn, delay, id }); return id as unknown as ReturnType<typeof setTimeout>; },
    clearTimer: id => { const at = timers.findIndex(timer => timer.id === id); if (at >= 0) timers.splice(at, 1); },
    restartBaseDelayMs: 100, maxIceRestarts: 3 });
  return { client, peer, sent, timers, get socket() { if (!socket) throw new Error("socket not initialized"); return socket; }, get closeCount() { return closeCount; },
    get peerCloseCount() { return peerCloseCount; }, get restartCount() { return restartCount; }, get stoppedTracks() { return stoppedTracks; } };
}
test("typed envelope rejects malformed messages", () => { assert.throws(() => parseLiveSignal({ type: "nonsense" })); assert.equal(parseLiveSignal(JSON.parse(envelope("ping"))).type, "ping"); });
test("socket open alone is not signaling readiness; health handshake is", async () => {
  const h = fakeHarness(); h.client.connect(); h.socket.readyState = 1; h.socket.onopen?.({});
  assert.equal(h.client.state.signalingReady, false);
  await h.client.receive(envelope("health", { status: "ok", signalingReady: true }));
  assert.equal(h.client.state.signalingReady, true); assert.equal(JSON.parse(h.sent[0]).type, "ping");
});
test("ICE restart backoff is bounded and keeps active session identity", () => {
  const h = fakeHarness(); h.client.connect(); h.socket.readyState = 1;
  h.peer.connectionState = "disconnected"; h.peer.onconnectionstatechange(); assert.equal(h.timers[0].delay, 100); h.timers.shift()!.fn();
  h.peer.connectionState = "failed"; h.peer.onconnectionstatechange(); assert.equal(h.timers[0].delay, 200); h.timers.shift()!.fn();
  h.peer.connectionState = "disconnected"; h.peer.onconnectionstatechange(); assert.equal(h.timers[0].delay, 400); h.timers.shift()!.fn();
  h.peer.connectionState = "failed"; h.peer.onconnectionstatechange(); assert.equal(h.timers.length, 0);
  const last = JSON.parse(h.sent.at(-1)!); assert.equal(last.sessionId, identity.sessionId); assert.equal(last.roomId, identity.roomId);
});
test("peer_left cancels timers and disposes tracks, peer, and socket exactly once", async () => {
  const h = fakeHarness(); h.client.connect(); h.socket.readyState = 1; h.peer.connectionState = "disconnected"; h.peer.onconnectionstatechange();
  assert.equal(h.timers.length, 1); await h.client.receive(envelope("peer_left"));
  assert.equal(h.client.isClosed, true); assert.equal(h.timers.length, 0); assert.equal(h.stoppedTracks, 1);
  assert.equal(h.peerCloseCount, 1); assert.equal(h.closeCount, 1); h.client.teardown("again"); assert.equal(h.peerCloseCount, 1);
});
test("local ICE candidates are forwarded and server ping is answered with pong", async () => {
  const h = fakeHarness(); h.client.connect(); h.socket.readyState = 1;
  h.peer.onicecandidate?.({ candidate: { toJSON: () => ({ candidate: "local-candidate" }) } });
  await h.client.receive(envelope("ping", { nonce: "n1" }));
  assert.equal(JSON.parse(h.sent[0]).type, "ice_candidate");
  assert.equal(JSON.parse(h.sent[1]).type, "pong");
});
test("transient peer recovery resets bounded ICE restart backoff", () => {
  const h = fakeHarness(); h.client.connect(); h.socket.readyState = 1;
  h.peer.connectionState = "disconnected"; h.peer.onconnectionstatechange(); assert.equal(h.timers[0].delay, 100);
  h.peer.connectionState = "connected"; h.peer.onconnectionstatechange(); assert.equal(h.timers.length, 0);
  h.peer.connectionState = "disconnected"; h.peer.onconnectionstatechange(); assert.equal(h.timers[0].delay, 100);
});
test("media readiness requires observed RTP bytes", async () => {
  const h = fakeHarness(); h.client.connect();
  assert.equal(await h.client.sampleMediaReadiness(), true);
  assert.equal(h.client.state.mediaReady, true);
});
test("socket errors dispose peer resources", () => {
  const h = fakeHarness(); h.client.connect(); h.socket.readyState = 1; h.socket.onerror?.({});
  assert.equal(h.client.isClosed, true); assert.equal(h.peerCloseCount, 1); assert.equal(h.closeCount, 1);
});
test("track_removed stops the matching receiver track", async () => {
  const h = fakeHarness(); h.client.connect();
  let stopped = 0;
  h.peer.getReceivers = () => [{ track: { id: "remote-track", stop() { stopped++; } } } as unknown as RTCRtpReceiver];
  await h.client.receive(envelope("track_removed", { trackId: "remote-track" }));
  assert.equal(stopped, 1);
});
test("ICE candidate forwards only for the active session", async () => {
  const h = fakeHarness(); h.client.connect(); let added = 0; h.peer.addIceCandidate = async () => { added++; };
  await h.client.receive(envelope("ice_candidate", { candidate: { candidate: "candidate:1" } }));
  const other = JSON.parse(envelope("ice_candidate", { candidate: {} })); other.sessionId = "other"; await h.client.receive(JSON.stringify(other));
  assert.equal(added, 1);
});
test("SFU readiness can only be set by a complete verified health response", () => {
  const h = fakeHarness(); h.client.connect();
  h.client.verifySfuHealth(true);
  assert.equal(h.client.state.sfuHealthVerified, false);
  h.client.verifySfuHealth({ ok: true, ready: true, service: "degame-sfu", node_id: "node-1",
    attestation: { algorithm: "HMAC-SHA256", endpoint_configured: true,
      claim_contract: ["node_id","room_id","session_id","iat","exp","nonce"], max_ttl_seconds: 60 } });
  assert.equal(h.client.state.sfuHealthVerified, true);
});
test("public LIVE readiness is NO-GO unless all four independent checks pass", () => {
  const partial = { signalingReady: true, peerReady: true, mediaReady: false, sfuHealthVerified: true };
  assert.equal(canActivatePublicBroadcast(partial), false); assert.equal(getLiveReadinessDecision(partial).state, "NO_GO");
  assert.equal(getLiveReadinessDecision({ signalingReady: true, peerReady: true, mediaReady: true, sfuHealthVerified: true }).state, "READY");
});
