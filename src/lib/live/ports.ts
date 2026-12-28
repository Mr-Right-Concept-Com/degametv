/** First-party DeGame Live capability ports. Runtime adapters are injected at the boundary. */
export type LiveSessionId = string & { readonly __brand: "LiveSessionId" };
export type LiveRoomId = string & { readonly __brand: "LiveRoomId" };
export type LiveParticipantId = string & { readonly __brand: "LiveParticipantId" };
export type MediaTrackKind = "audio" | "video" | "screen";
export type MediaTransport = "webrtc" | "hls" | "ll-hls";
/** Canonical live_broadcast_sessions lifecycle. Legacy live_streams lifecycle values are projections, never room authority. */
export type LiveLifecycle =
  | "DRAFT"
  | "SCHEDULED"
  | "TESTING"
  | "WAITING_FOR_SFU"
  | "LIVE_OPEN"
  | "LIVE_GATED"
  | "ENDING"
  | "PROCESSING_REPLAY"
  | "REPLAY_AVAILABLE"
  | "FAILED"
  | "CANCELLED";

export type LegacyLiveStreamLifecycle =
  | "ARCHIVED"
  | "CANCELLED"
  | "DRAFT"
  | "ENCODER_CONNECTED"
  | "ENCODER_DISCONNECTED"
  | "ENDING"
  | "LIVE"
  | "PROCESSING_REPLAY"
  | "PROVISIONING_FAILED"
  | "PUBLISHED_VOD"
  | "REPLAY_AVAILABLE"
  | "REPLAY_FAILED"
  | "SCHEDULED"
  | "WAITING_FOR_ENCODER";

export interface LiveSessionDescriptor {
  sessionId: LiveSessionId; roomId: LiveRoomId; creatorId: string; title: string;
  lifecycle: LiveLifecycle; privateTest: boolean; expiresAt: string;
}
export interface MediaIngestGrant {
  sessionId: LiveSessionId; signalingUrl: string; signalingToken: string;
  iceServers: RTCIceServer[]; expiresAt: string;
}
export interface MediaIngestPort {
  createPublisher(input: { session: LiveSessionDescriptor; participantId: LiveParticipantId; tracks: MediaTrackKind[] }): Promise<MediaIngestGrant>;
  revokePublisher(input: { sessionId: LiveSessionId; participantId: LiveParticipantId }): Promise<void>;
}
export interface SfuControlPort {
  createRoom(input: { session: LiveSessionDescriptor; maxPublishers: number; privateRoom: boolean }): Promise<{ roomId: LiveRoomId }>;
  closeRoom(input: { roomId: LiveRoomId; reason: "creator_ended" | "session_expired" | "entitlement_revoked" | "moderation" }): Promise<void>;
  getRoomHealth(input: { roomId: LiveRoomId }): Promise<{ connectedPublishers: number; connectedSubscribers: number; packetLossRatio: number; jitterMs: number; outboundBitrateBps: number }>;
}
export interface RelayCredentialPort {
  issueCredentials(input: {
    sessionId: LiveSessionId;
    participantId: LiveParticipantId;
    role: "publisher" | "subscriber" | "guest";
    ttlSeconds: number;
  }): Promise<{ username: string; credential: string; urls: string[]; expiresAt: string }>;
}
export interface TranscoderPort {
  start(input: { sessionId: LiveSessionId; source: "sfu"; profiles: Array<"audio" | "240p" | "360p" | "720p" | "1080p" | "2160p"> }): Promise<{ jobId: string }>;
  stop(input: { jobId: string }): Promise<void>;
}
export interface RecorderPort {
  start(input: { sessionId: LiveSessionId; source: "sfu"; objectPrefix: string }): Promise<{ recordingId: string }>;
  stop(input: { recordingId: string }): Promise<{ objectPrefix: string; durationSeconds: number }>;
}
export interface SimulcastRelayPort {
  start(input: { sessionId: LiveSessionId; source: "sfu"; destinationId: string; mode: "FULL_MIRROR" | "TEASER_CUTOFF" }): Promise<{ relayId: string }>;
  stop(input: { relayId: string }): Promise<void>;
}
export interface CdnSignerPort {
  signPlayback(input: { sessionId: LiveSessionId; objectPrefix: string; viewerId: string; expiresAt: string; allowedPaths: string[] }): Promise<{ cookieName: string; cookieValue: string; path: string; expiresAt: string }>;
}
export interface DrmLicensePort {
  issueLicense(input: { sessionId: LiveSessionId; viewerId: string; assetId: string; entitlementId: string }): Promise<{ licenseUrl: string; token: string; expiresAt: string }>;
}
export interface PlaybackPort {
  resolve(input: { sessionId: LiveSessionId; viewerId: string; preferredTransport: MediaTransport; dataSaver: boolean; audioOnly: boolean }): Promise<{ transport: MediaTransport; playbackUrl: string; expiresAt: string; quality: "audio" | "240p" | "360p" | "720p" | "1080p" | "2160p" }>;
}
export interface LiveCapabilityPorts {
  ingest: MediaIngestPort; sfu: SfuControlPort; relay: RelayCredentialPort; signalingTokens: SignalingTokenPort;
  transcoder: TranscoderPort; recorder: RecorderPort; simulcast: SimulcastRelayPort;
  cdnSigner: CdnSignerPort; drm: DrmLicensePort; playback: PlaybackPort;
}

export type LiveParticipantRole = "publisher" | "subscriber" | "guest";

/** Signs short-lived, room-scoped signaling grants; secret material stays inside the server adapter. */
export interface SignalingTokenPort {
  issue(input: {
    subjectId: string;
    role: LiveParticipantRole;
    roomId: string;
    sessionId: string;
    ttlSeconds: number;
  }): Promise<{ token: string; jti: string; expiresAt: string }>;
}
