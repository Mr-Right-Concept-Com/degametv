import assert from "node:assert/strict";
import { createHmac, generateKeyPairSync, sign as signEd25519 } from "node:crypto";
import { MediaStreamTrack } from "werift";
import test from "node:test";
import { WebSocket } from "ws";
import { verifySfuAttestation } from "../../../supabase/functions/_shared/live-sfu-attestation.ts";
import {
  NativeRelayCredentialAdapter,
  NativeSignalingTokenAdapter,
  NativeSfuControlAdapter,
  createSupabaseNativeSignalingCallbacks,
  createSupabaseRelayAuthorization,
} from "../../../src/server/live/native-media-adapters.js";
import { loadNativeMediaConfig } from "../src/config.js";
import { createNativeLivePortSet } from "../../../src/server/live/native-live-ports.js";
import type { LiveParticipantId, LiveRoomId, LiveSessionDescriptor, LiveSessionId } from "../../../src/lib/live/ports.js";
import { signSfuNodeAttestation } from "../src/attestation.js";
import { signControlRequest } from "../src/control-auth.js";
import { NativeSfuRoomManager, type PeerConnectionLike, type RoomSession } from "../src/room-manager.js";
import { createNativeMediaServer } from "../src/server.js";
import { issueNativeMediaGrant, verifyNativeMediaGrant, type NativeMediaGrantClaims } from "../src/tokens.js";

const NOW = Date.parse("2026-12-28T12:00:00.000Z");
const SESSION_ID = "11111111-1111-4111-8111-111111111111";
const ROOM_ID = "22222222-2222-4222-8222-222222222222";
const CONTROL_SECRET = "test-control-secret-at-least-32-characters";
const ATTESTATION_SECRET = "test-attestation-secret-at-least-32-characters";

function session(overrides: Partial<RoomSession> = {}): RoomSession {
  return {
    sessionId: SESSION_ID,
    roomId: ROOM_ID,
    creatorId: "creator-1",
    title: "Native SFU test",
    lifecycle: "WAITING_FOR_SFU",
    privateTest: true,
    expiresAt: "2027-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function claims(role: NativeMediaGrantClaims["role"], sub: string, jti: string): NativeMediaGrantClaims {
  return {
    iss: "degame-control",
    aud: "degame-native-media",
    sub,
    role,
    room_id: ROOM_ID,
    session_id: SESSION_ID,
    jti,
    iat: Math.floor(NOW / 1000),
    exp: Math.floor(NOW / 1000) + 120,
  };
}

type TestSocketMessage = { type?: string; payload?: Record<string, unknown> };

class FakePeer implements PeerConnectionLike {
  ontrack: ((event: unknown) => void) | null = null;
  onicecandidate: ((event: unknown) => void) | null = null;
  onconnectionstatechange: (() => void) | null = null;
  connectionState = "connected";
  signalingState = "stable";
  localDescription: unknown;
  closed = 0;
  readonly attached: unknown[] = [];
  readonly removed: unknown[] = [];
  readonly transceivers: Array<{ sender: { track: MediaStreamTrack | null; replaceTrack: (track: MediaStreamTrack | null) => Promise<void> } }> = [];

  addTrack(track: unknown): unknown {
    const sender = {
      track: track as MediaStreamTrack,
      replaceTrack: async (next: MediaStreamTrack | null) => {
        sender.track = next as MediaStreamTrack;
        if (next) this.attached.push(next);
      },
    };
    this.attached.push(track);
    return sender;
  }
  addTransceiver(): { sender: { track: MediaStreamTrack | null; replaceTrack: (track: MediaStreamTrack | null) => Promise<void> } } {
    const sender = {
      track: null as MediaStreamTrack | null,
      replaceTrack: async (next: MediaStreamTrack | null) => {
        sender.track = next;
        if (next) this.attached.push(next);
      },
    };
    const transceiver = { sender };
    this.transceivers.push(transceiver);
    return transceiver;
  }
  removeTrack(sender: unknown): void { this.removed.push(sender); }
  async createOffer(): Promise<unknown> { return { type: "offer", sdp: "v=0\\r\\n" }; }
  async createAnswer(): Promise<unknown> { return { type: "answer", sdp: "v=0\\r\\n" }; }
  async setLocalDescription(description: unknown): Promise<void> {
    this.localDescription = description;
    const value = description as { type: string };
    this.signalingState = value.type === "offer" ? "have-local-offer" : "stable";
  }
  async setRemoteDescription(description: unknown): Promise<void> {
    const value = description as { type: string };
    this.signalingState = value.type === "offer" ? "have-remote-offer" : "stable";
  }
  async addIceCandidate(): Promise<void> {}
  async close(): Promise<void> { this.closed += 1; this.connectionState = "closed"; }
  async getStats(): Promise<unknown> { return new Map(); }
}

class FakeSocket {
  readyState = 1;
  messages: TestSocketMessage[] = [];
  closeCalls: Array<{ code?: number; reason?: string }> = [];
  send(value: string): void { this.messages.push(JSON.parse(value) as TestSocketMessage); }
  close(code?: number, reason?: string): void {
    this.closeCalls.push({ code, reason });
    this.readyState = 3;
  }
}

test("EdDSA signaling grants are scoped, short-lived and signature verified", () => {
  const { privateKey, publicKey } = generateKeyPairSync("ed25519");
  const issued = issueNativeMediaGrant({
    subjectId: "creator-1",
    role: "publisher",
    roomId: ROOM_ID,
    sessionId: SESSION_ID,
    ttlSeconds: 90,
  }, privateKey, NOW);
  const verified = verifyNativeMediaGrant(issued.token, publicKey, NOW);
  assert.equal(verified.sub, "creator-1");
  assert.equal(verified.role, "publisher");
  assert.equal(verified.room_id, ROOM_ID);
  assert.equal(verified.session_id, SESSION_ID);
  assert.equal(verified.exp - verified.iat, 90);
  assert.throws(() => verifyNativeMediaGrant(issued.token, publicKey, NOW + 91_000), /expired/i);
  assert.throws(() => issueNativeMediaGrant({
    subjectId: "creator-1", role: "publisher", roomId: ROOM_ID, sessionId: SESSION_ID, ttlSeconds: 301,
  }, privateKey, NOW), /TTL/i);
  assert.throws(() => verifyNativeMediaGrant(issued.token + "x", publicKey, NOW), /signature/i);

  const [header, payload] = issued.token.split(".");
  const claimsWithShortTtl = JSON.parse(Buffer.from(payload!, "base64url").toString("utf8"));
  claimsWithShortTtl.exp = claimsWithShortTtl.iat + 1;
  const shortPayload = Buffer.from(JSON.stringify(claimsWithShortTtl)).toString("base64url");
  const shortInput = `${header}.${shortPayload}`;
  const shortSignature = signEd25519(null, Buffer.from(shortInput), privateKey).toString("base64url");
  assert.throws(() => verifyNativeMediaGrant(`${shortInput}.${shortSignature}`, publicKey, NOW), /TTL/i);

  const claimsWithBlankSubject = JSON.parse(Buffer.from(payload!, "base64url").toString("utf8"));
  claimsWithBlankSubject.sub = "   ";
  const blankPayload = Buffer.from(JSON.stringify(claimsWithBlankSubject)).toString("base64url");
  const blankInput = `${header}.${blankPayload}`;
  const blankSignature = signEd25519(null, Buffer.from(blankInput), privateKey).toString("base64url");
  assert.throws(() => verifyNativeMediaGrant(`${blankInput}.${blankSignature}`, publicKey, NOW), /claims/i);
});

test("Native SFU attestation is accepted by the existing live-sfu-attestation verifier", async () => {
  const signed = signSfuNodeAttestation({
    nodeId: "degame-sfu-test-01",
    roomId: ROOM_ID,
    sessionId: SESSION_ID,
    secret: ATTESTATION_SECRET,
    nowSeconds: Math.floor(NOW / 1000),
    nonce: "33333333-3333-4333-8333-333333333333",
  });
  const verified = await verifySfuAttestation(
    signed.claims,
    signed.signature,
    ATTESTATION_SECRET,
    Math.floor(NOW / 1000),
  );
  assert.equal(verified.node_id, "degame-sfu-test-01");
  assert.equal(verified.room_id, ROOM_ID);
  assert.equal(verified.session_id, SESSION_ID);
});

test("room creation, publisher/subscriber authorization, track forwarding and idempotent close", async () => {
  const peers: FakePeer[] = [];
  const manager = new NativeSfuRoomManager({
    now: () => NOW,
    peerConnectionFactory: () => {
      const peer = new FakePeer();
      peers.push(peer);
      return peer;
    },
  });
  assert.deepEqual(manager.createRoom({ session: session(), maxPublishers: 2, privateRoom: true }), { roomId: ROOM_ID });
  assert.deepEqual(manager.createRoom({ session: session(), maxPublishers: 2, privateRoom: true }), { roomId: ROOM_ID });

  const publisherSocket = new FakeSocket();
  const subscriberSocket = new FakeSocket();
  const publisherClaims = claims("publisher", "creator-1", "publisher-jti");
  const subscriberClaims = claims("subscriber", "viewer-1", "subscriber-jti");
  await manager.join(ROOM_ID, publisherClaims, publisherSocket);
  await manager.join(ROOM_ID, subscriberClaims, subscriberSocket);
  assert.equal(publisherSocket.messages[0].type, "health");
  assert.equal(subscriberSocket.messages[0].type, "health");
  assert.equal(publisherSocket.messages.some((message) => message.type === "offer"), true);
  assert.equal(subscriberSocket.messages.some((message) => message.type === "offer"), true);

  await manager.handleSignal(ROOM_ID, "creator-1", {
    version: 1,
    type: "answer",
    sessionId: SESSION_ID,
    roomId: ROOM_ID,
    peerId: "creator-1",
    sentAt: new Date(NOW).toISOString(),
    payload: { description: { type: "answer", sdp: "v=0\\r\\n" } },
  });
  await manager.handleSignal(ROOM_ID, "viewer-1", {
    version: 1,
    type: "answer",
    sessionId: SESSION_ID,
    roomId: ROOM_ID,
    peerId: "viewer-1",
    sentAt: new Date(NOW).toISOString(),
    payload: { description: { type: "answer", sdp: "v=0\\r\\n" } },
  });

  const publisherPeer = peers[0];
  publisherPeer.ontrack?.({ track: new MediaStreamTrack({ kind: "video" }) });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(peers[1].attached.length, 1);
  assert.equal(subscriberSocket.messages.some((message) => message.type === "track_added"), true);

  const health = await manager.getRoomHealth({ roomId: ROOM_ID });
  assert.equal(health.connectedPublishers, 1);
  assert.equal(health.connectedSubscribers, 1);

  await manager.closeRoom({ roomId: ROOM_ID, reason: "moderation" });
  await manager.closeRoom({ roomId: ROOM_ID, reason: "moderation" });
  assert.equal(peers.every((peer) => peer.closed === 1), true);
  assert.equal(publisherSocket.closeCalls.length, 1);
  assert.equal(subscriberSocket.closeCalls.length, 1);
  assert.equal(manager.getNodeRoomCount(), 0);
  assert.equal((await manager.getRoomHealth({ roomId: ROOM_ID })).connectedPublishers, 0);
});

test("failed participant negotiation rolls back room membership and closes transport", async () => {
  const peer = new FakePeer();
  peer.createOffer = async () => { throw new Error("offer negotiation failed"); };
  const manager = new NativeSfuRoomManager({ now: () => NOW, peerConnectionFactory: () => peer });
  manager.createRoom({ session: session(), maxPublishers: 2, privateRoom: true });
  const socket = new FakeSocket();
  await assert.rejects(
    () => manager.join(ROOM_ID, claims("publisher", "failed-peer", "failed-join-jti"), socket),
    /offer negotiation failed/i,
  );
  assert.equal(peer.closed, 1);
  assert.equal(socket.closeCalls.length, 1);
  assert.equal((await manager.getRoomHealth({ roomId: ROOM_ID })).connectedPublishers, 0);
  await assert.rejects(
    () => manager.join(ROOM_ID, claims("publisher", "failed-peer", "failed-join-jti"), new FakeSocket()),
    /already been used/i,
  );
});

test("room rejects wrong session bindings, replayed grants and excess publishers", async () => {
  const peers: FakePeer[] = [];
  const manager = new NativeSfuRoomManager({
    now: () => NOW,
    peerConnectionFactory: () => {
      const peer = new FakePeer();
      peers.push(peer);
      return peer;
    },
  });
  manager.createRoom({ session: session(), maxPublishers: 1, privateRoom: false });
  assert.throws(() => manager.createRoom({
    session: session({ lifecycle: "CANCELLED" }),
    maxPublishers: 1,
    privateRoom: false,
  }), /lifecycle/i);
  await assert.rejects(() => manager.join(ROOM_ID, { ...claims("publisher", "x", "wrong"), session_id: "wrong-session" }, new FakeSocket()), /bound/i);
  await manager.join(ROOM_ID, claims("publisher", "creator-1", "single-use-jti"), new FakeSocket());
  await assert.rejects(() => manager.join(ROOM_ID, claims("subscriber", "viewer-1", "single-use-jti"), new FakeSocket()), /already been used/i);
  await assert.rejects(() => manager.join(ROOM_ID, claims("guest", "guest-1", "guest-jti"), new FakeSocket()), /capacity/i);
});

test("HTTP control API authenticates requests, issues attestation and closes rooms", async (context) => {
  const { privateKey, publicKey } = generateKeyPairSync("ed25519");
  const publicPem = publicKey.export({ type: "spki", format: "pem" }).toString();
  const peers: FakePeer[] = [];
  const manager = new NativeSfuRoomManager({
    peerConnectionFactory: () => {
      const peer = new FakePeer();
      peers.push(peer);
      return peer;
    },
  });
  let releaseSlowJoin: () => void = () => {};
  let markSlowJoinStarted: () => void = () => {};
  let markSlowCleanup: () => void = () => {};
  let releaseQueueJoin: () => void = () => {};
  let markQueueJoinStarted: () => void = () => {};
  let markQueueCleanup: () => void = () => {};
  const slowJoinGate = new Promise<void>((resolve) => { releaseSlowJoin = resolve; });
  const slowJoinStarted = new Promise<void>((resolve) => { markSlowJoinStarted = resolve; });
  const slowCleanup = new Promise<void>((resolve) => { markSlowCleanup = resolve; });
  const queueJoinGate = new Promise<void>((resolve) => { releaseQueueJoin = resolve; });
  const queueJoinStarted = new Promise<void>((resolve) => { markQueueJoinStarted = resolve; });
  const queueCleanup = new Promise<void>((resolve) => { markQueueCleanup = resolve; });
  const originalJoin = manager.join.bind(manager);
  manager.join = async (roomId, grant, socket) => {
    if (grant.sub === "viewer-slow") {
      markSlowJoinStarted();
      await slowJoinGate;
    }
    if (grant.sub === "viewer-queue") {
      markQueueJoinStarted();
      await queueJoinGate;
    }
    return originalJoin(roomId, grant, socket);
  };
  const originalRemoveParticipant = manager.removeParticipant.bind(manager);
  manager.removeParticipant = async (roomId, participantId, reason) => {
    await originalRemoveParticipant(roomId, participantId, reason);
    if (participantId === "viewer-slow" && reason === "socket_closed_during_join") markSlowCleanup();
    if (participantId === "viewer-queue" && reason === "socket_closed_during_join") markQueueCleanup();
  };
  const config = {
    nodeId: "degame-sfu-test-01",
    host: "127.0.0.1",
    port: 0,
    controlSecret: CONTROL_SECRET,
    attestationSecret: ATTESTATION_SECRET,
    signalingPublicKey: publicPem,
    iceServers: [],
    maxPendingSignalMessages: 128,
  };
  const { server } = createNativeMediaServer(config, manager);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  context.after(async () => new Promise<void>((resolve) => server.close(() => resolve())));
  const address = server.address();
  assert.ok(address && typeof address === "object");
  const base = "http://127.0.0.1:" + address.port;

  async function control(path: string, method: "GET" | "POST", value?: unknown): Promise<Response> {
    const body = value === undefined ? "" : JSON.stringify(value);
    const signature = signControlRequest(body, CONTROL_SECRET, undefined, undefined, method, path);
    return fetch(base + path, {
      method,
      headers: {
        "content-type": "application/json",
        "x-degame-timestamp": signature.timestamp,
        "x-degame-nonce": signature.nonce,
        "x-degame-signature": signature.signature,
      },
      ...(method === "POST" ? { body } : {}),
    });
  }

  const nativeControl = new NativeSfuControlAdapter({
    baseUrl: base,
    controlSecret: CONTROL_SECRET,
  });
  const created = await nativeControl.createRoom({
    session: session() as unknown as LiveSessionDescriptor,
    maxPublishers: 2,
    privateRoom: true,
  });
  assert.equal(created.roomId, ROOM_ID);

  const unsigned = await fetch(base + "/v1/rooms/" + ROOM_ID + "/health");
  assert.equal(unsigned.status, 401);

  const attestation = await nativeControl.attestRoom({
    roomId: ROOM_ID as LiveRoomId,
    sessionId: SESSION_ID as LiveSessionId,
  });
  const verifiedAttestation = await verifySfuAttestation(
    attestation.claims,
    attestation.signature,
    ATTESTATION_SECRET,
  );
  assert.equal(verifiedAttestation.node_id, "degame-sfu-test-01");
  assert.equal(verifiedAttestation.room_id, ROOM_ID);
  assert.equal(verifiedAttestation.session_id, SESSION_ID);

  const token = issueNativeMediaGrant({
    subjectId: "viewer-1",
    role: "subscriber",
    roomId: ROOM_ID,
    sessionId: SESSION_ID,
    ttlSeconds: 60,
  }, privateKey);
  const socket = new WebSocket("ws://127.0.0.1:" + address.port + "/v1/signaling", [
    "degame.live.v1",
    "bearer." + token.token,
  ]);
  const authenticated = new Promise<Record<string, unknown>>((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("signaling auth timed out")), 3000);
    socket.on("message", (raw) => {
      const message = JSON.parse(raw.toString());
      if (message.type === "health") {
        clearTimeout(timeout);
        resolve(message as Record<string, unknown>);
      }
    });
    socket.on("error", reject);
  });
  await new Promise<void>((resolve, reject) => {
    socket.once("open", () => resolve());
    socket.once("error", reject);
  });
  const authMessage = await authenticated;
  assert.equal((authMessage.payload as Record<string, unknown>).signalingReady, true);
  await nativeControl.removeParticipant({
    roomId: ROOM_ID as LiveRoomId,
    participantId: "viewer-1" as LiveParticipantId,
    reason: "moderation",
  });
  if (socket.readyState !== WebSocket.CLOSED) {
    await new Promise<void>((resolve) => socket.once("close", () => resolve()));
  }
  assert.equal(socket.readyState, WebSocket.CLOSED);

  const burstToken = issueNativeMediaGrant({
    subjectId: "viewer-2",
    role: "subscriber",
    roomId: ROOM_ID,
    sessionId: SESSION_ID,
    ttlSeconds: 60,
  }, privateKey);
  const burstSocket = new WebSocket("ws://127.0.0.1:" + address.port + "/v1/signaling", [
    "degame.live.v1",
    "bearer." + burstToken.token,
  ]);
  await new Promise<void>((resolve, reject) => {
    burstSocket.once("open", () => resolve());
    burstSocket.once("error", reject);
  });
  const rateLimited = new Promise<{ code: number; reason: string }>((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("signaling rate-limit close timed out")), 3_000);
    burstSocket.once("close", (code, reason) => {
      clearTimeout(timeout);
      resolve({ code, reason: reason.toString() });
    });
  });
  const ping = JSON.stringify({
    version: 1,
    type: "ping",
    sessionId: SESSION_ID,
    roomId: ROOM_ID,
    peerId: "viewer-2",
    sentAt: new Date().toISOString(),
    payload: {},
  });
  for (let index = 0; index < 61; index += 1) burstSocket.send(ping);
  assert.deepEqual(await rateLimited, { code: 4429, reason: "signaling_rate_limited" });

  const slowToken = issueNativeMediaGrant({
    subjectId: "viewer-slow",
    role: "subscriber",
    roomId: ROOM_ID,
    sessionId: SESSION_ID,
    ttlSeconds: 60,
  }, privateKey);
  const slowSocket = new WebSocket("ws://127.0.0.1:" + address.port + "/v1/signaling", [
    "degame.live.v1",
    "bearer." + slowToken.token,
  ]);
  await new Promise<void>((resolve, reject) => {
    slowSocket.once("open", () => resolve());
    slowSocket.once("error", reject);
  });
  await slowJoinStarted;
  const slowSocketClosed = new Promise<void>((resolve) => slowSocket.once("close", () => resolve()));
  slowSocket.close();
  await slowSocketClosed;
  releaseSlowJoin();
  await slowCleanup;
  assert.equal(peers.at(-1)?.closed, 1);
  assert.equal((await nativeControl.getRoomHealth({ roomId: ROOM_ID as LiveRoomId })).connectedSubscribers, 0);

  config.maxPendingSignalMessages = 1;
  const queueToken = issueNativeMediaGrant({
    subjectId: "viewer-queue",
    role: "subscriber",
    roomId: ROOM_ID,
    sessionId: SESSION_ID,
    ttlSeconds: 60,
  }, privateKey);
  const queueSocket = new WebSocket("ws://127.0.0.1:" + address.port + "/v1/signaling", [
    "degame.live.v1",
    "bearer." + queueToken.token,
  ]);
  await new Promise<void>((resolve, reject) => {
    queueSocket.once("open", () => resolve());
    queueSocket.once("error", reject);
  });
  await queueJoinStarted;
  const queueClosed = new Promise<{ code: number; reason: string }>((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("signaling queue close timed out")), 3_000);
    queueSocket.once("close", (code, reason) => {
      clearTimeout(timeout);
      resolve({ code, reason: reason.toString() });
    });
  });
  const queuedPing = JSON.stringify({
    version: 1,
    type: "ping",
    sessionId: SESSION_ID,
    roomId: ROOM_ID,
    peerId: "viewer-queue",
    sentAt: new Date().toISOString(),
    payload: {},
  });
  queueSocket.send(queuedPing);
  queueSocket.send(queuedPing);
  assert.deepEqual(await queueClosed, { code: 4429, reason: "signaling_queue_full" });
  releaseQueueJoin();
  await queueCleanup;
  assert.equal(peers.at(-1)?.closed, 1);
  config.maxPendingSignalMessages = 128;

  const invalidToken = issueNativeMediaGrant({
    subjectId: "viewer-invalid",
    role: "subscriber",
    roomId: ROOM_ID,
    sessionId: SESSION_ID,
    ttlSeconds: 60,
  }, privateKey);
  const invalidSocket = new WebSocket("ws://127.0.0.1:" + address.port + "/v1/signaling", [
    "degame.live.v1",
    "bearer." + invalidToken.token,
  ]);
  await new Promise<void>((resolve, reject) => {
    invalidSocket.once("open", () => resolve());
    invalidSocket.once("error", reject);
  });
  const invalidClose = new Promise<{ code: number; reason: string }>((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("invalid signaling close timed out")), 3_000);
    invalidSocket.once("close", (code, reason) => {
      clearTimeout(timeout);
      resolve({ code, reason: reason.toString() });
    });
  });
  invalidSocket.send(JSON.stringify({
    version: 1,
    type: "ping",
    sessionId: SESSION_ID,
    roomId: ROOM_ID,
    peerId: "somebody-else",
    sentAt: new Date().toISOString(),
    payload: {},
  }));
  assert.deepEqual(await invalidClose, { code: 4400, reason: "invalid_signaling_message" });

  await nativeControl.closeRoom({ roomId: ROOM_ID as LiveRoomId, reason: "moderation" });
  const health = await nativeControl.getRoomHealth({ roomId: ROOM_ID as LiveRoomId });
  assert.equal(health.connectedSubscribers, 0);
  socket.close();
});

test("control signatures are bound to timestamp, body and one-time nonce", () => {
  const manager = new (class {
    verifier = new (requireControlVerifier())(CONTROL_SECRET, () => Math.floor(NOW / 1000));
  })();
  const body = JSON.stringify({ roomId: ROOM_ID });
  const signature = signControlRequest(
    body,
    CONTROL_SECRET,
    String(Math.floor(NOW / 1000)),
    "12345678-1234-4234-8234-123456789abc",
    "POST",
    "/",
  );
  const headers = {
    "x-degame-timestamp": signature.timestamp,
    "x-degame-nonce": signature.nonce,
    "x-degame-signature": signature.signature,
  };
  assert.equal(manager.verifier.verify(body, headers), true);
  assert.equal(manager.verifier.verify(body, headers), false);
  assert.equal(manager.verifier.verify(body + "tampered", headers), false);
});

function requireControlVerifier(): typeof import("../src/control-auth.js").ControlRequestVerifier {
  // Static import is used by the test module; this helper keeps the test grouping explicit.
  return ControlRequestVerifierForTest;
}

import { ControlRequestVerifier as ControlRequestVerifierForTest } from "../src/control-auth.js";

test("control-plane token adapter requires the Supabase authorization callback", async () => {
  const { privateKey, publicKey } = generateKeyPairSync("ed25519");
  const privatePem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
  let authorizations = 0;
  let audits = 0;
  const adapter = new NativeSignalingTokenAdapter(
    privatePem,
    async (input) => {
      authorizations += 1;
      return input.sessionId === SESSION_ID && input.roomId === ROOM_ID && input.role === "publisher";
    },
    async (input) => {
      audits += 1;
      assert.equal(input.subjectId, "creator-1");
      assert.equal(input.role, "publisher");
      assert.equal(input.roomId, ROOM_ID);
      assert.equal(input.sessionId, SESSION_ID);
      assert.ok(input.jti);
      assert.ok(Date.parse(input.expiresAt) > Date.now());
    },
  );
  const grant = await adapter.issue({
    subjectId: "creator-1",
    role: "publisher",
    roomId: ROOM_ID,
    sessionId: SESSION_ID,
    ttlSeconds: 90,
  });
  assert.equal(verifyNativeMediaGrant(grant.token, publicKey).sub, "creator-1");
  assert.equal(authorizations, 1);
  assert.equal(audits, 1);

  const denied = new NativeSignalingTokenAdapter(privatePem, async () => false, async () => {
    throw new Error("audit must not run after denied authorization");
  });
  await assert.rejects(() => denied.issue({
    subjectId: "viewer-1",
    role: "subscriber",
    roomId: ROOM_ID,
    sessionId: SESSION_ID,
    ttlSeconds: 90,
  }), /authorization denied/i);
});

test("native TURN credentials use coturn REST HMAC-SHA1 and authorization gate", async () => {
  const secret = "coturn-native-shared-secret-long-enough";
  const adapter = new NativeRelayCredentialAdapter(
    secret,
    ["turn:turn.degame.internal:3478?transport=udp", "turns:turn.degame.internal:5349"],
    async (input) => input.sessionId === SESSION_ID && input.participantId === "viewer-1",
  );
  const grant = await adapter.issueCredentials({
    sessionId: SESSION_ID as LiveSessionId,
    participantId: "viewer-1" as LiveParticipantId,
    role: "subscriber",
    ttlSeconds: 300,
  });
  assert.equal(grant.credential, createHmac("sha1", secret).update(grant.username).digest("base64"));
  assert.equal(grant.urls.length, 2);
  assert.equal(Date.parse(grant.expiresAt) > Date.now(), true);
  await assert.rejects(() => adapter.issueCredentials({
    sessionId: SESSION_ID as LiveSessionId,
    participantId: "other" as LiveParticipantId,
    role: "subscriber",
    ttlSeconds: 300,
  }), /authorization denied/i);
});

test("media node rejects Supabase and control-plane private credentials", () => {
  const { publicKey } = generateKeyPairSync("ed25519");
  const publicPem = publicKey.export({ type: "spki", format: "pem" }).toString();
  const env = {
    DEGAME_SFU_NODE_ID: "degame-sfu-config-test",
    DEGAME_MEDIA_CONTROL_SECRET: CONTROL_SECRET,
    DEGAME_SFU_ATTESTATION_SECRET: ATTESTATION_SECRET,
    DEGAME_SIGNALING_PUBLIC_KEY: publicPem,
  } as NodeJS.ProcessEnv;
  for (const forbidden of [
    "SUPABASE_SERVICE_ROLE_KEY",
    "SUPABASE_SECRET_KEY",
    "SUPABASE_SERVICE_KEY",
    "DEGAME_SIGNALING_PRIVATE_KEY",
    "DEGAME_TURN_SHARED_SECRET",
  ]) {
    env[forbidden] = "must-never-be-present";
    assert.throws(() => loadNativeMediaConfig(env), /must not receive privileged control-plane credentials/i);
    delete env[forbidden];
  }
  const config = loadNativeMediaConfig(env);
  assert.equal(config.nodeId, "degame-sfu-config-test");
  assert.deepEqual(config.signalingRateLimit, { capacity: 60, refillPerSecond: 12 });
  assert.equal(config.maxPendingSignalMessages, 128);

  env.DEGAME_SIGNALING_MAX_PENDING_MESSAGES = "32";
  assert.equal(loadNativeMediaConfig(env).maxPendingSignalMessages, 32);
  delete env.DEGAME_SIGNALING_MAX_PENDING_MESSAGES;

  env.DEGAME_SIGNALING_RATE_LIMIT_CAPACITY = "24";
  env.DEGAME_SIGNALING_RATE_LIMIT_REFILL_PER_SECOND = "6";
  assert.deepEqual(loadNativeMediaConfig(env).signalingRateLimit, { capacity: 24, refillPerSecond: 6 });

  for (const [name, value] of [
    ["DEGAME_SIGNALING_RATE_LIMIT_CAPACITY", "0"],
    ["DEGAME_SIGNALING_RATE_LIMIT_CAPACITY", "1.5"],
    ["DEGAME_SIGNALING_RATE_LIMIT_CAPACITY", "10001"],
    ["DEGAME_SIGNALING_RATE_LIMIT_REFILL_PER_SECOND", "0"],
    ["DEGAME_SIGNALING_RATE_LIMIT_REFILL_PER_SECOND", "1001"],
    ["DEGAME_SIGNALING_RATE_LIMIT_REFILL_PER_SECOND", "not-a-number"],
    ["DEGAME_SIGNALING_MAX_PENDING_MESSAGES", "0"],
    ["DEGAME_SIGNALING_MAX_PENDING_MESSAGES", "1.5"],
    ["DEGAME_SIGNALING_MAX_PENDING_MESSAGES", "10001"],
  ]) {
    env[name] = value;
    assert.throws(() => loadNativeMediaConfig(env), new RegExp(name));
    delete env[name];
  }
});

test("user-scoped Supabase callbacks authorize and audit signaling grants through existing RPCs", async () => {
  const calls: Array<{ name: string; args: Record<string, unknown> }> = [];
  const client = {
    auth: {
      async getUser() {
        return { data: { user: { id: "creator-1" } }, error: null };
      },
    },
    async rpc(name: string, args: Record<string, unknown>) {
      calls.push({ name, args });
      if (name === "live_authorize_signaling") {
        return {
          data: {
            session_id: SESSION_ID,
            room_id: ROOM_ID,
            creator_id: "creator-1",
            lifecycle_state: "WAITING_FOR_SFU",
            session_mode: "PRIVATE_TEST",
            entitled: false,
          },
          error: null,
        };
      }
      return { data: null, error: null };
    },
  };
  const callbacks = createSupabaseNativeSignalingCallbacks(client);
  assert.equal(await callbacks.authorize({
    subjectId: "creator-1",
    role: "publisher",
    roomId: ROOM_ID,
    sessionId: SESSION_ID,
  }), true);
  await callbacks.audit({
    subjectId: "creator-1",
    role: "publisher",
    roomId: ROOM_ID,
    sessionId: SESSION_ID,
    jti: "66666666-6666-4666-8666-666666666666",
    expiresAt: new Date(Date.now() + 90_000).toISOString(),
  });
  assert.deepEqual(calls.map((call) => call.name), [
    "live_authorize_signaling",
    "live_audit_signaling_token",
  ]);
  assert.equal(calls[0].args.p_participant_role, "publisher");
  assert.equal(calls[1].args.p_jti, "66666666-6666-4666-8666-666666666666");

  const relayAuthorize = createSupabaseRelayAuthorization(client);
  assert.equal(await relayAuthorize({
    sessionId: SESSION_ID as LiveSessionId,
    participantId: "creator-1" as LiveParticipantId,
    role: "publisher",
  }), true);
});

test("native live port composition binds DeGame Native adapters behind the existing ports", () => {
  const { privateKey } = generateKeyPairSync("ed25519");
  const privatePem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
  const client = {
    auth: {
      async getUser() {
        return { data: { user: { id: "creator-1" } }, error: null };
      },
    },
    async rpc() {
      return { data: { session_id: SESSION_ID, room_id: ROOM_ID }, error: null };
    },
  };
  const ports = createNativeLivePortSet({
    mediaControlUrl: "http://127.0.0.1:7888",
    mediaControlSecret: CONTROL_SECRET,
    signalingPrivateKeyPem: privatePem,
    turnSharedSecret: "coturn-native-shared-secret-long-enough",
    turnUrls: ["turn:turn.degame.internal:3478?transport=udp"],
    supabaseClient: client,
    fetcher: async () => new Response(JSON.stringify({ roomId: ROOM_ID }), { status: 200 }),
  });
  assert.equal(typeof ports.sfuControl.createRoom, "function");
  assert.equal(typeof ports.sfuControl.closeRoom, "function");
  assert.equal(typeof ports.signalingTokens.issue, "function");
  assert.equal(typeof ports.relayCredentials.issueCredentials, "function");
});
