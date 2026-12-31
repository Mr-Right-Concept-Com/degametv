export type LiveSignalType = "offer" | "answer" | "ice_candidate" | "ice_restart" | "track_added" | "track_removed" | "peer_left" | "ping" | "pong" | "health";
export interface LiveSignalEnvelope<T = unknown> {
  version: 1; type: LiveSignalType; sessionId: string; roomId: string; peerId: string; sentAt: string; payload: T;
}
export interface LiveReadiness {
  signalingReady: boolean; peerReady: boolean; mediaReady: boolean; sfuHealthVerified: boolean;
}
export const EMPTY_LIVE_READINESS: LiveReadiness = Object.freeze({ signalingReady: false, peerReady: false, mediaReady: false, sfuHealthVerified: false });
export function canActivatePublicBroadcast(r: LiveReadiness): boolean {
  return r.signalingReady && r.peerReady && r.mediaReady && r.sfuHealthVerified;
}
const MAX_SIGNAL_IDENTIFIER_LENGTH = 256;
const MAX_SIGNAL_PAYLOAD_BYTES = 64 * 1024;

export function parseLiveSignal(value: unknown): LiveSignalEnvelope {
  if (!value || typeof value !== "object") throw new Error("Invalid signaling envelope");
  const row = value as Record<string, unknown>;
  const allowed: LiveSignalType[] = ["offer","answer","ice_candidate","ice_restart","track_added","track_removed","peer_left","ping","pong","health"];
  if (row.version !== 1 || typeof row.type !== "string" || !allowed.includes(row.type as LiveSignalType)
    || typeof row.sessionId !== "string" || !row.sessionId.trim()
    || typeof row.roomId !== "string" || !row.roomId.trim()
    || typeof row.peerId !== "string" || !row.peerId.trim()
    || typeof row.sentAt !== "string" || !row.sentAt.trim()
    || !Number.isFinite(Date.parse(row.sentAt)) || !("payload" in row)
    || row.sessionId.length > MAX_SIGNAL_IDENTIFIER_LENGTH
    || row.roomId.length > MAX_SIGNAL_IDENTIFIER_LENGTH
    || row.peerId.length > MAX_SIGNAL_IDENTIFIER_LENGTH) {
    throw new Error("Invalid signaling envelope");
  }
  let payloadBytes: number;
  try {
    const serialized = JSON.stringify(row.payload);
    if (serialized === undefined) throw new Error("Payload is not JSON serializable");
    payloadBytes = new TextEncoder().encode(serialized).byteLength;
  } catch {
    throw new Error("Invalid signaling payload");
  }
  if (payloadBytes > MAX_SIGNAL_PAYLOAD_BYTES) throw new Error("Signaling payload exceeds the size limit");
  return row as unknown as LiveSignalEnvelope;
}
type SocketLike = {
  readyState: number; onopen: ((event: unknown) => void) | null; onmessage: ((event: { data: unknown }) => void) | null;
  onerror: ((event: unknown) => void) | null; onclose: ((event: unknown) => void) | null;
  send(data: string): void; close(code?: number, reason?: string): void;
};
type PeerLike = {
  connectionState: string; onconnectionstatechange: (() => void) | null; onicecandidate?: ((event: { candidate: RTCIceCandidate | null }) => void) | null; restartIce?: () => void;
  getStats: () => Promise<RTCStatsReport>; getReceivers: () => RTCRtpReceiver[]; getSenders: () => RTCRtpSender[];
  addIceCandidate: (candidate: RTCIceCandidateInit) => Promise<void>;
  setRemoteDescription: (description: RTCSessionDescriptionInit) => Promise<void>;
  createAnswer: () => Promise<RTCSessionDescriptionInit>; setLocalDescription: (description: RTCSessionDescriptionInit) => Promise<void>;
  close: () => void;
};
export interface LiveSignalClientOptions {
  url: string; token: string; sessionId: string; roomId: string; peerId: string; peerConnection: PeerLike;
  localTracks?: MediaStreamTrack[]; createSocket?: (url: string, protocols: string[]) => SocketLike;
  onReadiness?: (readiness: LiveReadiness) => void; onEvent?: (event: LiveSignalEnvelope) => void;
  maxIceRestarts?: number; restartBaseDelayMs?: number;
  setTimer?: (callback: () => void, delay: number) => ReturnType<typeof setTimeout>;
  clearTimer?: (timer: ReturnType<typeof setTimeout>) => void;
}
export class LiveSignalClient {
  private socket: SocketLike | null = null;
  private restartTimer: ReturnType<typeof setTimeout> | null = null;
  private restartAttempts = 0;
  private closed = false;
  private readiness: LiveReadiness = { ...EMPTY_LIVE_READINESS };
  private readonly setTimer: NonNullable<LiveSignalClientOptions["setTimer"]>;
  private readonly clearTimer: NonNullable<LiveSignalClientOptions["clearTimer"]>;
  constructor(private readonly options: LiveSignalClientOptions) {
    this.setTimer = options.setTimer ?? ((fn, ms) => setTimeout(fn, ms));
    this.clearTimer = options.clearTimer ?? clearTimeout;
  }
  get state(): LiveReadiness { return { ...this.readiness }; }
  get isClosed(): boolean { return this.closed; }
  connect(): void {
    if (this.closed) throw new Error("Signaling client has been closed");
    if (!this.options.token) throw new Error("A short-lived signaling token is required");
    const factory = this.options.createSocket ?? ((url, protocols) => new WebSocket(url, protocols));
    const socket = factory(this.options.url, ["degame.live.v1", "bearer." + this.options.token]);
    this.socket = socket;
    socket.onopen = () => {
      if (this.closed) return;
      this.send("ping", { nonce: globalThis.crypto?.randomUUID?.() ?? String(Date.now()) });
      // OPEN is not signaling readiness; only a scoped server health event can mark ready.
    };
    socket.onmessage = event => { void this.receive(event.data); };
    socket.onerror = () => this.teardown("socket_error");
    socket.onclose = () => { if (!this.closed) this.teardown("socket_closed"); };
    this.options.peerConnection.onconnectionstatechange = () => this.onPeerState();
    this.options.peerConnection.onicecandidate = event => {
      if (event.candidate) this.send("ice_candidate", { candidate: event.candidate.toJSON() });
    };
    this.onPeerState();
  }
  send(type: LiveSignalType, payload: unknown): void {
    if (!this.socket || this.socket.readyState !== 1 || this.closed) return;
    const envelope: LiveSignalEnvelope = { version: 1, type, sessionId: this.options.sessionId, roomId: this.options.roomId,
      peerId: this.options.peerId, sentAt: new Date().toISOString(), payload };
    // Apply the same envelope and resource limits to locally generated messages as inbound data.
    const validated = parseLiveSignal(envelope);
    this.socket.send(JSON.stringify(validated));
  }
  async receive(raw: unknown): Promise<void> {
    if (this.closed) return;
    let event: LiveSignalEnvelope;
    try { event = parseLiveSignal(JSON.parse(typeof raw === "string" ? raw : String(raw))); } catch { return; }
    if (event.sessionId !== this.options.sessionId || event.roomId !== this.options.roomId) return;
    this.options.onEvent?.(event);
    switch (event.type) {
      case "health": {
        const p = event.payload as { status?: unknown; signalingReady?: unknown };
        this.setReadiness({ signalingReady: p?.status === "ok" && p?.signalingReady === true });
        break;
      }
      case "pong": break;
      case "ping": this.send("pong", event.payload); break;
      case "offer": {
        const description = (event.payload as { description?: RTCSessionDescriptionInit }).description;
        if (!description) return;
        await this.options.peerConnection.setRemoteDescription(description);
        const answer = await this.options.peerConnection.createAnswer();
        await this.options.peerConnection.setLocalDescription(answer);
        this.send("answer", { description: answer });
        break;
      }
      case "answer": {
        const description = (event.payload as { description?: RTCSessionDescriptionInit }).description;
        if (description) await this.options.peerConnection.setRemoteDescription(description);
        break;
      }
      case "ice_candidate": {
        const candidate = (event.payload as { candidate?: RTCIceCandidateInit }).candidate;
        if (candidate) await this.options.peerConnection.addIceCandidate(candidate);
        break;
      }
      case "ice_restart": this.options.peerConnection.restartIce?.(); break;
      case "track_removed": {
        const trackId = (event.payload as { trackId?: string }).trackId;
        if (trackId) for (const receiver of this.options.peerConnection.getReceivers()) if (receiver.track.id === trackId) receiver.track.stop();
        break;
      }
      case "peer_left": this.teardown("peer_left"); break;
      case "track_added": break;
    }
  }
  async sampleMediaReadiness(): Promise<boolean> {
    if (this.closed) return false;
    const stats = await this.options.peerConnection.getStats();
    let flowing = false;
    stats.forEach(report => {
      const row = report as RTCStats & { bytesSent?: number; bytesReceived?: number };
      if ((row.type === "outbound-rtp" || row.type === "inbound-rtp") && Number(row.bytesSent ?? row.bytesReceived ?? 0) > 0) flowing = true;
    });
    this.setReadiness({ mediaReady: flowing });
    return flowing;
  }
  verifySfuHealth(value: unknown): void {
    if (!value || typeof value !== "object") { this.setReadiness({ sfuHealthVerified: false }); return; }
    const row = value as Record<string, unknown>;
    const attestation = row.attestation && typeof row.attestation === "object"
      ? row.attestation as Record<string, unknown> : {};
    const claims = Array.isArray(attestation.claim_contract) ? attestation.claim_contract as unknown[] : [];
    const required = ["node_id", "room_id", "session_id", "iat", "exp", "nonce"];
    const verified = row.ok === true && row.ready === true && typeof row.service === "string"
      && typeof row.node_id === "string" && row.node_id.length > 0 && attestation.algorithm === "HMAC-SHA256"
      && attestation.endpoint_configured === true && required.every(key => claims.includes(key))
      && typeof attestation.max_ttl_seconds === "number" && attestation.max_ttl_seconds > 0 && attestation.max_ttl_seconds <= 60;
    this.setReadiness({ sfuHealthVerified: verified });
  }
  private onPeerState(): void {
    const state = this.options.peerConnection.connectionState;
    this.setReadiness({ peerReady: state === "connected" });
    if (state === "connected") { this.restartAttempts = 0; this.cancelRestart(); }
    else if (state === "disconnected" || state === "failed") this.scheduleIceRestart();
  }
  private scheduleIceRestart(): void {
    if (this.closed || this.restartTimer || !this.socket || this.socket.readyState !== 1) return;
    const max = this.options.maxIceRestarts ?? 3;
    if (this.restartAttempts >= max) return;
    const delay = (this.options.restartBaseDelayMs ?? 500) * (2 ** this.restartAttempts);
    this.restartAttempts += 1;
    this.restartTimer = this.setTimer(() => {
      this.restartTimer = null;
      if (this.closed) return;
      this.options.peerConnection.restartIce?.();
      this.send("ice_restart", { attempt: this.restartAttempts, sessionId: this.options.sessionId });
    }, delay);
  }
  private cancelRestart(): void { if (this.restartTimer) this.clearTimer(this.restartTimer); this.restartTimer = null; }
  private setReadiness(patch: Partial<LiveReadiness>): void {
    this.readiness = { ...this.readiness, ...patch }; this.options.onReadiness?.({ ...this.readiness });
  }
  teardown(reason = "client_closed"): void {
    if (this.closed) return;
    this.closed = true; this.cancelRestart();
    this.setReadiness({ signalingReady: false, peerReady: false, mediaReady: false, sfuHealthVerified: false });
    for (const track of this.options.localTracks ?? []) { try { track.stop(); } catch { /* best-effort */ } }
    try { this.options.peerConnection.close(); } catch { /* best-effort */ }
    const socket = this.socket; this.socket = null;
    if (socket && socket.readyState < 2) { try { socket.close(1000, reason.slice(0, 120)); } catch { /* best-effort */ } }
  }
}
