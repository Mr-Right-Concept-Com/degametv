import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import test from "node:test";
import { MediaStreamTrack, RTCPeerConnection, type RTCSessionDescriptionInit } from "werift";
import { WebSocket } from "ws";
import { signControlRequest } from "../src/control-auth.js";
import { createNativeMediaServer } from "../src/server.js";
import { issueNativeMediaGrant } from "../src/tokens.js";

const ROOM_ID = "44444444-4444-4444-8444-444444444444";
const SESSION_ID = "55555555-5555-4555-8555-555555555555";
const CONTROL_SECRET = "native-sfu-integration-control-secret";
const ATTESTATION_SECRET = "native-sfu-integration-attestation-secret";

interface SignalEnvelope {
  version: 1;
  type: string;
  sessionId: string;
  roomId: string;
  peerId: string;
  sentAt: string;
  payload: Record<string, unknown>;
}

function envelope(peerId: string, type: string, payload: Record<string, unknown>): string {
  const value: SignalEnvelope = {
    version: 1,
    type,
    sessionId: SESSION_ID,
    roomId: ROOM_ID,
    peerId,
    sentAt: new Date().toISOString(),
    payload,
  };
  return JSON.stringify(value);
}

async function connectClient(
  url: string,
  token: string,
  peerId: string,
  peer: RTCPeerConnection,
): Promise<WebSocket> {
  const socket = new WebSocket(url, ["degame.live.v1", "bearer." + token]);
  await new Promise<void>((resolve, reject) => {
    socket.once("open", resolve);
    socket.once("error", reject);
  });

  const health = new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("Signaling health event was not received.")), 8000);
    let sawHealth = false;
    let sawOffer = false;
    const complete = () => {
      if (sawHealth && sawOffer) {
        clearTimeout(timeout);
        resolve();
      }
    };
    socket.on("message", (raw) => {
      const message = JSON.parse(raw.toString()) as SignalEnvelope;
      if (message.type === "health") {
        sawHealth = true;
        complete();
        return;
      }
      if (message.type === "ice_candidate") {
        const candidate = message.payload.candidate;
        if (candidate) void peer.addIceCandidate(candidate as RTCIceCandidateInit);
        return;
      }
      if (message.type === "offer") {
        void (async () => {
          const description = message.payload.description as RTCSessionDescriptionInit;
          await peer.setRemoteDescription(description);
          const answer = await peer.createAnswer();
          await peer.setLocalDescription(answer);
          socket.send(envelope(peerId, "answer", {
            description: peer.localDescription ?? answer,
          }));
          sawOffer = true;
          complete();
        })().catch(reject);
      }
    });
  });

  peer.onicecandidate = (event) => {
    if (event.candidate) {
      socket.send(envelope(peerId, "ice_candidate", { candidate: event.candidate.toJSON() }));
    }
  };
  await health;
  return socket;
}

test("DeGame Native SFU speaks the existing LiveSignalClient protocol and forwards publisher tracks", async (context) => {
  const { privateKey, publicKey } = generateKeyPairSync("ed25519");
  const publicPem = publicKey.export({ type: "spki", format: "pem" }).toString();
  const config = {
    nodeId: "degame-native-sfu-integration",
    host: "127.0.0.1",
    port: 0,
    controlSecret: CONTROL_SECRET,
    attestationSecret: ATTESTATION_SECRET,
    signalingPublicKey: publicPem,
    iceServers: [],
  };
  const { server } = createNativeMediaServer(config);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  assert.ok(address && typeof address === "object");
  const base = "http://127.0.0.1:" + address.port;
  const wsUrl = "ws://127.0.0.1:" + address.port + "/v1/signaling";
  const sockets: WebSocket[] = [];
  const peers: RTCPeerConnection[] = [];
  context.after(async () => {
    for (const socket of sockets) socket.close();
    for (const peer of peers) await peer.close();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  const session = {
    sessionId: SESSION_ID,
    roomId: ROOM_ID,
    creatorId: "creator-native",
    title: "Native WebRTC forwarding",
    lifecycle: "WAITING_FOR_SFU",
    privateTest: true,
    expiresAt: "2027-01-01T00:00:00.000Z",
  };
  const createBody = JSON.stringify({ session, maxPublishers: 2, privateRoom: true });
  const createSignature = signControlRequest(
    createBody,
    CONTROL_SECRET,
    undefined,
    undefined,
    "POST",
    "/v1/rooms",
  );
  const created = await fetch(base + "/v1/rooms", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-degame-timestamp": createSignature.timestamp,
      "x-degame-nonce": createSignature.nonce,
      "x-degame-signature": createSignature.signature,
    },
    body: createBody,
  });
  assert.equal(created.status, 201);

  const publisherToken = issueNativeMediaGrant({
    subjectId: "creator-native",
    role: "publisher",
    roomId: ROOM_ID,
    sessionId: SESSION_ID,
    ttlSeconds: 120,
  }, privateKey);
  const publisher = new RTCPeerConnection({ iceServers: [] });
  peers.push(publisher);
  publisher.addTrack(new MediaStreamTrack({ kind: "video" }));
  const publisherSocket = await connectClient(wsUrl, publisherToken.token, "creator-native", publisher);
  sockets.push(publisherSocket);

  const subscriberToken = issueNativeMediaGrant({
    subjectId: "viewer-native",
    role: "subscriber",
    roomId: ROOM_ID,
    sessionId: SESSION_ID,
    ttlSeconds: 120,
  }, privateKey);
  const subscriber = new RTCPeerConnection({ iceServers: [] });
  peers.push(subscriber);
  subscriber.addTransceiver("video", { direction: "recvonly" });
  const receivedTrack = new Promise<string>((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("Subscriber did not receive the publisher track.")), 8000);
    subscriber.ontrack = (event) => {
      if (event.track.kind !== "video") return;
      clearTimeout(timeout);
      resolve(event.track.kind);
    };
  });
  const subscriberSocket = await connectClient(wsUrl, subscriberToken.token, "viewer-native", subscriber);
  sockets.push(subscriberSocket);

  assert.equal(await receivedTrack, "video");
  assert.equal(publisherSocket.protocol, "degame.live.v1");
  assert.equal(subscriberSocket.protocol, "degame.live.v1");
});
