import { RTCPeerConnection, type MediaStreamTrack } from "werift";
import type { NativeMediaGrantClaims } from "./tokens.js";

export type RoomCloseReason =
  | "creator_ended"
  | "session_expired"
  | "entitlement_revoked"
  | "moderation";

export interface RoomSession {
  sessionId: string;
  roomId: string;
  creatorId: string;
  title: string;
  lifecycle: string;
  privateTest: boolean;
  expiresAt: string;
}

export interface NativeSocket {
  readyState?: number;
  send(data: string): void;
  close(code?: number, reason?: string): void;
}

export interface MediaSenderLike {
  track?: MediaStreamTrack | null;
  replaceTrack?(track: MediaStreamTrack | null): Promise<unknown> | unknown;
}

export interface PeerConnectionLike {
  addTrack(track: MediaStreamTrack): unknown;
  addTransceiver?(
    kind: "audio" | "video",
    init: { direction: "sendonly" | "recvonly" },
  ): { sender: MediaSenderLike };
  removeTrack?(sender: unknown): void;
  createOffer(): Promise<unknown>;
  createAnswer(): Promise<unknown>;
  setLocalDescription(description: unknown): Promise<unknown>;
  setRemoteDescription(description: unknown): Promise<unknown>;
  addIceCandidate(candidate: unknown): Promise<unknown>;
  restartIce?(): void;
  close(): Promise<unknown> | unknown;
  getStats?(): Promise<unknown>;
  connectionState?: string;
  signalingState?: string;
  localDescription?: unknown;
  ontrack?: ((event: { track: MediaStreamTrack }) => void) | null;
  onicecandidate?: ((event: { candidate: unknown }) => void) | null;
  onconnectionstatechange?: (() => void) | null;
}

export interface NativeSignalEnvelope {
  version: 1;
  type: string;
  sessionId: string;
  roomId: string;
  peerId: string;
  sentAt: string;
  payload: unknown;
}

export type PeerConnectionFactory = (config: { iceServers: unknown[] }) => PeerConnectionLike;

interface PublishedTrack {
  key: string;
  publisherId: string;
  track: MediaStreamTrack;
}

interface Participant {
  id: string;
  role: NativeMediaGrantClaims["role"];
  claims: NativeMediaGrantClaims;
  socket: NativeSocket;
  peer: PeerConnectionLike;
  senders: Map<string, MediaSenderLike>;
  reservedSenders: Map<"audio" | "video", MediaSenderLike>;
  attachedTracks: Set<string>;
  negotiationQueue: Promise<void>;
  pendingNegotiationReason?: string;
  expiryTimer?: NodeJS.Timeout;
  joinedAt: number;
}

interface Room {
  session: RoomSession;
  maxPublishers: number;
  privateRoom: boolean;
  state: "open" | "closing" | "closed";
  participants: Map<string, Participant>;
  tracks: Map<string, PublishedTrack>;
  closePromise?: Promise<void>;
  closedAt?: number;
  lastStats?: { at: number; outboundBytes: number };
}

function send(socket: NativeSocket, message: unknown): void {
  if (socket.readyState !== undefined && socket.readyState !== 1) return;
  socket.send(JSON.stringify(message));
}

function parseDescription(value: unknown, expected: "offer" | "answer"): { type: "offer" | "answer"; sdp: string } {
  if (!value || typeof value !== "object") throw new Error("Missing SDP description.");
  const description = value as Record<string, unknown>;
  if (description.type !== expected || typeof description.sdp !== "string" || description.sdp.length > 1_000_000) {
    throw new Error("Invalid " + expected + " SDP description.");
  }
  return { type: expected, sdp: description.sdp };
}

export class NativeSfuRoomManager {
  private readonly rooms = new Map<string, Room>();
  private readonly consumedJtis = new Map<string, number>();
  private readonly peerFactory: PeerConnectionFactory;
  private readonly iceServers: unknown[];
  private readonly now: () => number;
  private readonly nodeId: string;

  constructor(options: {
    iceServers?: unknown[];
    peerConnectionFactory?: PeerConnectionFactory;
    now?: () => number;
    nodeId?: string;
  } = {}) {
    this.iceServers = options.iceServers ?? [];
    this.peerFactory = options.peerConnectionFactory
      ?? ((config) => new RTCPeerConnection(config as never) as unknown as PeerConnectionLike);
    this.now = options.now ?? Date.now;
    this.nodeId = options.nodeId ?? "degame-native-sfu";
  }

  createRoom(input: { session: RoomSession; maxPublishers: number; privateRoom: boolean }): { roomId: string } {
    this.pruneClosedRooms();
    const session = input.session;
    if (!session.sessionId || !session.roomId || !session.creatorId) throw new Error("Incomplete live session descriptor.");
    const allocatableStates = ["DRAFT", "SCHEDULED", "TESTING", "WAITING_FOR_SFU", "LIVE_OPEN", "LIVE_GATED"];
    if (!allocatableStates.includes(session.lifecycle)) throw new Error("Session lifecycle does not permit media-room allocation.");
    if (!Number.isInteger(input.maxPublishers) || input.maxPublishers < 1 || input.maxPublishers > 100) {
      throw new Error("maxPublishers must be between 1 and 100.");
    }
    if (!Number.isFinite(Date.parse(session.expiresAt)) || Date.parse(session.expiresAt) <= this.now()) {
      throw new Error("Cannot allocate an expired live session.");
    }
    const existing = this.rooms.get(session.roomId);
    if (existing) {
      if (existing.session.sessionId !== session.sessionId) throw new Error("Room ID is already bound to another session.");
      if (existing.state !== "open") throw new Error("Closed room IDs cannot be reopened.");
      return { roomId: session.roomId };
    }
    this.rooms.set(session.roomId, {
      session,
      maxPublishers: input.maxPublishers,
      privateRoom: input.privateRoom,
      state: "open",
      participants: new Map(),
      tracks: new Map(),
    });
    return { roomId: session.roomId };
  }

  async join(
    roomId: string,
    claims: NativeMediaGrantClaims,
    socket: NativeSocket,
  ): Promise<{ participantId: string; role: string }> {
    const room = this.rooms.get(roomId);
    if (!room || room.state !== "open") throw new Error("Live room is unavailable.");
    if (claims.room_id !== roomId || claims.session_id !== room.session.sessionId) {
      throw new Error("Signaling grant is not bound to this room and session.");
    }
    if (claims.exp <= Math.floor(this.now() / 1000)) throw new Error("Signaling grant expired.");
    if (Date.parse(room.session.expiresAt) <= this.now()) throw new Error("Live session has expired.");
    this.pruneConsumedJtis();
    if (this.consumedJtis.has(claims.jti)) throw new Error("Signaling grant has already been used.");
    if (this.consumedJtis.size >= 100_000) throw new Error("Signaling replay guard is at capacity.");
    if (room.participants.has(claims.sub)) throw new Error("Participant is already connected.");
    if (claims.role === "publisher" || claims.role === "guest") {
      const publishers = [...room.participants.values()].filter((p) => p.role !== "subscriber").length;
      if (publishers >= room.maxPublishers) throw new Error("Live room publisher capacity reached.");
    }

    const peer = this.peerFactory({ iceServers: this.iceServers });
    const participant: Participant = {
      id: claims.sub,
      role: claims.role,
      claims,
      socket,
      peer,
      senders: new Map(),
      reservedSenders: new Map(),
      attachedTracks: new Set(),
      negotiationQueue: Promise.resolve(),
      joinedAt: this.now(),
    };
    this.consumedJtis.set(claims.jti, claims.exp);
    room.participants.set(participant.id, participant);

    try {
    if (peer.addTransceiver) {
      const direction = participant.role === "subscriber" ? "sendonly" : "recvonly";
      for (const kind of ["audio", "video"] as const) {
        const transceiver = peer.addTransceiver(kind, { direction });
        if (participant.role === "subscriber") participant.reservedSenders.set(kind, transceiver.sender);
      }
    }

    participant.expiryTimer = setTimeout(() => {
      void this.removeParticipant(roomId, participant.id, "grant_expired");
    }, Math.max(0, claims.exp * 1000 - this.now()));
    participant.expiryTimer.unref?.();

    peer.onicecandidate = (event) => {
      if (event.candidate) this.sendEnvelope(participant, "ice_candidate", { candidate: event.candidate });
    };
    peer.ontrack = (event) => {
      if (participant.role === "subscriber") return;
      if (!event.track || typeof event.track.kind !== "string") return;
      void this.publishTrack(room, participant, event.track);
    };
    peer.onconnectionstatechange = () => {
      this.sendEnvelope(participant, "health", {
        status: "ok",
        signalingReady: true,
        peerState: peer.connectionState ?? "unknown",
      });
    };

    if (participant.role === "subscriber") {
      for (const published of room.tracks.values()) await this.attachTrack(participant, published);
    }
    this.sendEnvelope(participant, "health", { status: "ok", signalingReady: true });
    await this.queueOffer(participant, "initial");
    return { participantId: participant.id, role: participant.role };
    } catch (error) {
      await this.removeParticipant(roomId, participant.id, "join_setup_failed");
      throw error;
    }
  }

  async handleSignal(roomId: string, participantId: string, message: unknown): Promise<void> {
    const room = this.rooms.get(roomId);
    const participant = room?.participants.get(participantId);
    if (!room || room.state !== "open" || !participant) throw new Error("Signaling participant is not active.");
    if (!message || typeof message !== "object") throw new Error("Invalid signaling message.");
    const envelope = message as NativeSignalEnvelope;
    const sentAt = Date.parse(envelope.sentAt);
    if (
      envelope.version !== 1 ||
      envelope.sessionId !== room.session.sessionId ||
      envelope.roomId !== roomId ||
      envelope.peerId !== participant.id ||
      !Number.isFinite(sentAt) ||
      Math.abs(this.now() - sentAt) > 120_000
    ) throw new Error("Signaling envelope is not bound to this participant/session.");
    if (participant.claims.exp <= Math.floor(this.now() / 1000) || Date.parse(room.session.expiresAt) <= this.now()) {
      await this.removeParticipant(roomId, participantId, "grant_expired");
      throw new Error("Signaling grant or live session expired.");
    }
    const payload = envelope.payload && typeof envelope.payload === "object"
      ? envelope.payload as Record<string, unknown>
      : {};
    switch (envelope.type) {
      case "answer":
        await participant.peer.setRemoteDescription(parseDescription(payload.description, "answer"));
        if (participant.pendingNegotiationReason) {
          await this.queueOffer(participant, participant.pendingNegotiationReason);
        }
        return;
      case "ice_candidate":
        if (payload.candidate) await participant.peer.addIceCandidate(payload.candidate);
        return;
      case "ice_restart":
        participant.peer.restartIce?.();
        await this.queueOffer(participant, "ice_restart");
        return;
      case "ping":
        this.sendEnvelope(participant, "pong", payload);
        return;
      case "pong":
        return;
      default:
        throw new Error("Unsupported client signaling message.");
    }
  }

  async removeParticipant(roomId: string, participantId: string, reason = "participant_left"): Promise<void> {
    const room = this.rooms.get(roomId);
    const participant = room?.participants.get(participantId);
    if (!room || room.state !== "open" || !participant) return;
    const safeReason = /^[a-zA-Z0-9_.:-]{1,64}$/.test(reason) ? reason : "participant_removed";
    room.participants.delete(participantId);
    if (participant.expiryTimer) clearTimeout(participant.expiryTimer);
    if (participant.role !== "subscriber") {
      for (const [key, published] of room.tracks) {
        if (published.publisherId !== participantId) continue;
        room.tracks.delete(key);
        for (const subscriber of room.participants.values()) {
          if (subscriber.role !== "subscriber") continue;
          const sender = subscriber.senders.get(key);
          if (sender !== undefined) {
            if (sender.replaceTrack) {
              await sender.replaceTrack(null);
              if (!subscriber.reservedSenders.has(published.track.kind as "audio" | "video")) {
                subscriber.reservedSenders.set(published.track.kind as "audio" | "video", sender);
              }
            } else {
              subscriber.peer.removeTrack?.(sender);
              void this.queueOffer(subscriber, "track_removed").catch(() =>
                this.removeParticipant(room.session.roomId, subscriber.id, "negotiation_failed"),
              );
            }
            subscriber.senders.delete(key);
            subscriber.attachedTracks.delete(key);
          }
          this.sendEnvelope(subscriber, "track_removed", { trackId: published.track.id, publisherId: participantId });
        }
      }
    }
    this.sendEnvelope(participant, "peer_left", { reason: safeReason });
    try { participant.socket.close(4004, safeReason); } catch { /* socket may already be gone */ }
    try { await participant.peer.close(); } catch { /* best-effort transport cleanup */ }
  }

  async closeRoom(input: { roomId: string; reason: RoomCloseReason }): Promise<void> {
    const room = this.rooms.get(input.roomId);
    if (!room || room.state === "closed") return;
    if (room.closePromise) return room.closePromise;
    room.state = "closing";
    room.closePromise = (async () => {
      const participants = [...room.participants.values()];
      for (const participant of participants) {
        if (participant.expiryTimer) clearTimeout(participant.expiryTimer);
        this.sendEnvelope(participant, "peer_left", { reason: input.reason });
        try { participant.socket.close(4003, input.reason); } catch { /* socket may already be gone */ }
      }
      await Promise.allSettled(participants.map((participant) => Promise.resolve(participant.peer.close())));
      room.participants.clear();
      room.tracks.clear();
      room.state = "closed";
      room.closedAt = this.now();
    })();
    return room.closePromise;
  }

  async getRoomHealth(input: { roomId: string }): Promise<{
    connectedPublishers: number;
    connectedSubscribers: number;
    packetLossRatio: number;
    jitterMs: number;
    outboundBitrateBps: number;
  }> {
    const room = this.rooms.get(input.roomId);
    if (!room || room.state !== "open") {
      return { connectedPublishers: 0, connectedSubscribers: 0, packetLossRatio: 0, jitterMs: 0, outboundBitrateBps: 0 };
    }
    const participants = [...room.participants.values()];
    let packetsLost = 0;
    let packetsReceived = 0;
    let jitterMs = 0;
    let outboundBytes = 0;
    for (const participant of participants) {
      if (!participant.peer.getStats) continue;
      try {
        const report = await participant.peer.getStats();
        const rows = report instanceof Map
          ? [...report.values()]
          : Array.isArray(report)
            ? report
            : report && typeof report === "object"
              ? Object.values(report)
              : [];
        for (const row of rows) {
          if (!row || typeof row !== "object") continue;
          const stat = row as Record<string, unknown>;
          if (stat.type === "inbound-rtp") {
            packetsLost += Number(stat.packetsLost ?? 0);
            packetsReceived += Number(stat.packetsReceived ?? 0);
            jitterMs = Math.max(jitterMs, Number(stat.jitter ?? 0) * 1000);
          }
          if (stat.type === "outbound-rtp") outboundBytes += Number(stat.bytesSent ?? 0);
        }
      } catch { /* metrics are best-effort; room control remains available */ }
    }
    const now = this.now();
    let outboundBitrateBps = 0;
    if (room.lastStats && now > room.lastStats.at && outboundBytes >= room.lastStats.outboundBytes) {
      outboundBitrateBps = Math.round(((outboundBytes - room.lastStats.outboundBytes) * 8 * 1000) / (now - room.lastStats.at));
    }
    room.lastStats = { at: now, outboundBytes };
    const packetTotal = packetsLost + packetsReceived;
    return {
      connectedPublishers: participants.filter((p) => p.role !== "subscriber").length,
      connectedSubscribers: participants.filter((p) => p.role === "subscriber").length,
      packetLossRatio: packetTotal ? packetsLost / packetTotal : 0,
      jitterMs,
      outboundBitrateBps,
    };
  }

  getRoomSession(roomId: string): RoomSession | null {
    const room = this.rooms.get(roomId);
    if (!room || room.state !== "open" || Date.parse(room.session.expiresAt) <= this.now()) return null;
    return room.session;
  }

  getNodeRoomCount(): number {
    return [...this.rooms.values()].filter((room) => room.state === "open").length;
  }

  private async publishTrack(room: Room, publisher: Participant, track: MediaStreamTrack): Promise<void> {
    if (room.state !== "open" || publisher.role === "subscriber") return;
    const key = publisher.id + ":" + String(track.id ?? room.tracks.size + 1);
    if (room.tracks.has(key)) return;
    room.tracks.set(key, { key, publisherId: publisher.id, track });
    for (const participant of room.participants.values()) {
      if (participant.role !== "subscriber") continue;
      await this.attachTrack(participant, { key, publisherId: publisher.id, track });
      await this.queueOffer(participant, "track_added");
      this.sendEnvelope(participant, "track_added", { trackId: track.id, kind: track.kind, publisherId: publisher.id });
    }
  }

  private async attachTrack(participant: Participant, published: PublishedTrack): Promise<void> {
    if (participant.attachedTracks.has(published.key)) return;
    const kind = published.track.kind;
    const reserved = participant.reservedSenders.get(kind as "audio" | "video");
    let sender: MediaSenderLike;
    if (reserved?.replaceTrack) {
      await reserved.replaceTrack(published.track);
      participant.reservedSenders.delete(kind as "audio" | "video");
      sender = reserved;
    } else {
      sender = participant.peer.addTrack(published.track) as MediaSenderLike;
    }
    participant.senders.set(published.key, sender);
    participant.attachedTracks.add(published.key);
  }

  private queueOffer(participant: Participant, reason: string): Promise<void> {
    participant.pendingNegotiationReason = reason;
    participant.negotiationQueue = participant.negotiationQueue.then(async () => {
      if (!participant.pendingNegotiationReason) return;
      if (participant.peer.signalingState && participant.peer.signalingState !== "stable") return;
      const pendingReason = participant.pendingNegotiationReason;
      participant.pendingNegotiationReason = undefined;
      const offer = await participant.peer.createOffer();
      await participant.peer.setLocalDescription(offer);
      this.sendEnvelope(participant, "offer", {
        description: participant.peer.localDescription ?? offer,
        reason: pendingReason,
      });
    }).catch((error: unknown) => {
      this.sendEnvelope(participant, "peer_left", { reason: "negotiation_failed" });
      throw error;
    });
    return participant.negotiationQueue;
  }

  private sendEnvelope(
    participant: Participant,
    type: "offer" | "answer" | "ice_candidate" | "track_added" | "track_removed" | "peer_left" | "ping" | "pong" | "health",
    payload: unknown,
  ): void {
    send(participant.socket, {
      version: 1,
      type,
      sessionId: participant.claims.session_id,
      roomId: participant.claims.room_id,
      peerId: this.nodeId,
      sentAt: new Date(this.now()).toISOString(),
      payload,
    });
  }

  private pruneClosedRooms(): void {
    const cutoff = this.now() - 24 * 60 * 60 * 1000;
    for (const [roomId, room] of this.rooms) {
      if (room.state === "closed" && room.closedAt !== undefined && room.closedAt <= cutoff) {
        this.rooms.delete(roomId);
      }
    }
  }

  private pruneConsumedJtis(): void {
    const now = Math.floor(this.now() / 1000);
    for (const [jti, expiresAt] of this.consumedJtis) if (expiresAt <= now) this.consumedJtis.delete(jti);
  }
}
