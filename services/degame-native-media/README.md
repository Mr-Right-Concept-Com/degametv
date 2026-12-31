# DeGame Native Media Node — Stage 3B

DeGame-owned signaling and SFU room service. It provides room allocation, publisher/viewer authorization, WebRTC peer lifecycle, audio/video track forwarding, participant removal, room health, node attestation and idempotent emergency room termination.

The SFU uses Werift as its WebRTC protocol implementation library. Room policy, session binding, participant roles, track routing, control API, attestation, revocation and orchestration are DeGame-owned. This is not a LiveKit/mediasoup hosted dependency; no external live platform is required at runtime.

## Local run

From the repository root:

- npm run start:native-media
- npm run test:native-media
- npm run typecheck:native-media

The node listens on DEGAME_MEDIA_HOST:DEGAME_MEDIA_PORT (default 0.0.0.0:7888). WebSocket signaling is /v1/signaling. Authenticated control routes are /v1/rooms, /v1/rooms/:roomId/close, /v1/rooms/:roomId/participants/:participantId/remove, /v1/rooms/:roomId/health and /v1/attestation. /healthz and /readyz are node probes.

## Runtime configuration

Secrets are injected at runtime from Admin Vault / deployment secret storage; never commit values.

Media node:
- DEGAME_SFU_NODE_ID — stable node identity.
- DEGAME_MEDIA_CONTROL_SECRET — service-to-service HMAC key shared only with DeGame API control plane.
- DEGAME_SIGNALING_PUBLIC_KEY — Ed25519 public key used to verify scoped signaling JWTs.
- DEGAME_SFU_ATTESTATION_SECRET — HMAC key used to sign the existing live-sfu-attestation claim format.
- DEGAME_TURN_ICE_SERVERS — optional JSON array of ICE server descriptors.
- DEGAME_MEDIA_HOST and DEGAME_MEDIA_PORT — bind configuration.
- DEGAME_SIGNALING_RATE_LIMIT_CAPACITY — per-connection signaling token-bucket burst capacity (default 60; valid range 1–10000).
- DEGAME_SIGNALING_RATE_LIMIT_REFILL_PER_SECOND — per-connection token refill rate (default 12 messages/second; valid range greater than 0 and at most 1000).
- DEGAME_SIGNALING_MAX_PENDING_MESSAGES — maximum queued inbound messages per authenticated socket (default 128; valid range 1–10000).

The signaling limiter is local to each authenticated connection. It protects the node from abusive bursts and is not a substitute for distributed/IP-level admission control or shared replay protection across multiple media nodes.

Control plane only:
- DEGAME_SIGNALING_PRIVATE_KEY — matching Ed25519 private key used to mint signaling JWTs. Never place this key on a media node.
- TURN shared secret — used by the DeGame API adapter and coturn to generate/verify coturn REST credentials. It is not required by the SFU node.

The process deliberately refuses to start if any Supabase service-role/secret key, DEGAME_SIGNALING_PRIVATE_KEY or DEGAME_TURN_SHARED_SECRET is present in its environment. It does not import Supabase SDKs, connect to Supabase, or possess database credentials.

## Trust and authorization flow

1. DeGame API authenticates the user and uses a user-scoped Supabase client. It calls live_authorize_signaling with p_session_id and p_participant_role; auth.uid() remains the end user.
2. The API mints an EdDSA JWT binding sub, role, room_id, session_id, jti, iat and exp. TTL is 60–120 seconds, matching live_audit_signaling_token's database contract. Before returning the token, the API writes jti through live_audit_signaling_token. The private key remains in the API; the media node has only the public key.
3. The existing LiveSignalClient wire protocol is used unchanged: WebSocket subprotocols are degame.live.v1 and bearer.<JWT>. Messages use the version-1 envelope with sessionId, roomId, peerId, sentAt and payload. The node verifies the JWT during the WebSocket upgrade, checks room/session binding, and consumes jti once for the token lifetime.
4. The server initiates WebRTC offers. Publisher peers answer with their sending transceivers; viewer peers answer with receiving transceivers. ICE candidates and ping/pong use the existing LiveSignalClient envelope.
5. TURN credentials are minted by the API adapter only after user-scoped live_authorize_signaling succeeds for the requested role. Credentials use coturn REST HMAC-SHA1 format and bounded expiry.
6. The media node returns a 45-second HMAC attestation (node_id, room_id, session_id, iat, exp, nonce) in the exact wire format verified by supabase/functions/_shared/live-sfu-attestation.ts. The DeGame control plane forwards {claims, signature} to the live-sfu-attestation Edge Function. That Edge Function—not the media node—holds Supabase service-role credentials and calls live_attest_sfu_ready.
7. The existing database session transition guard remains authoritative. A node health response alone does not open a public or paid broadcast.

## Adapter composition

src/server/live/native-media-adapters.ts implements NativeSfuControlAdapter, NativeSignalingTokenAdapter and NativeRelayCredentialAdapter. createNativeLivePortSet in src/server/live/native-live-ports.ts composes them behind the existing SfuControlPort, SignalingTokenPort and RelayCredentialPort contracts. Its Supabase client must be user-scoped; it must never receive a service-role client.

## Emergency close

SfuControlPort.closeRoom() maps to an authenticated, idempotent POST /v1/rooms/:roomId/close. The node marks the room closing before closing sockets and peer connections, emits peer_left, removes participants/tracks, and retains a closed tombstone for 24 hours. Participant-level moderation maps to POST /v1/rooms/:roomId/participants/:participantId/remove.

The broader Stage 3A emergency takedown still must execute ingest revocation, relay stop, playback revocation, realtime broadcast and durable audit in the DeGame control plane.

## Stage 3B limitations / production gates

This is the first private vertical slice, not production certification:

- Room and consumed-token state are in-process. Multi-node deployments need shared, durable replay/revocation and room-placement state.
- Node restart loses in-memory rooms; orchestration must reconcile authoritative Supabase session state and recover/terminate sessions truthfully.
- Audio/video tracks are forwarded through DeGame-owned room routing and WebRTC transceivers. Per-viewer simulcast layer selection, congestion adaptation and multi-encoding bitrate control are not complete.
- TURN is a credential hook only; a coturn deployment and real network traversal test are still required.
- Before public use, complete multi-node capacity/load tests, real device/browser/OBS interop, network impairment tests, durable emergency-takedown outbox, session-wide grant revocation, operational monitoring and Stage 3I certification.
- No public LIVE, production DDL, production deployment or provider-binding change is included.
