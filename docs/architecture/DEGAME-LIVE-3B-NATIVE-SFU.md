# DeGame Native Signaling & SFU — Stage 3B

- **Status:** Core private vertical slice implemented; Stage 3B remains IN PROGRESS.
- **Architecture authority:** ADR-026 — FIRST-PARTY MEDIA SOVEREIGNTY.
- **Baseline:** Stage 3A commit e86eb79a60dc0ac1dd04b4492e84fc64eb5e0aab is pushed to origin/main.
- **Execution:** Existing persistent /vercel/degametv checkout, main branch.
- **Safety:** No production DDL, live database data mutation, media deployment, Cloudflare deployment, provider-binding mutation or public LIVE activation.

## 1. Implemented components

### Native media node

Location: services/degame-native-media/

- HTTP control server and WebSocket signaling endpoint.
- DeGame-owned room allocation and canonical session binding.
- Publisher, subscriber and guest participant roles with capacity enforcement.
- Werift WebRTC peer connections, audio/video transceiver setup and publisher-track forwarding.
- Server-offer/client-answer signaling flow compatible with the existing LiveSignalClient.
- ICE candidate exchange, ICE restart, ping/pong, health, track-added/removed and peer-left envelopes.
- Participant removal endpoint.
- Idempotent closeRoom with closing state set before peer/socket teardown and a 24-hour in-process closed-room tombstone.
- Node identity, health/readiness probes and signed SFU room attestation.
- HMAC-authenticated control API signatures bound to timestamp, nonce, HTTP method, path and body.
- Runtime guard rejects Supabase service-role/secret keys, the control-plane signaling private key and the TURN shared secret.

### Control-plane adapters

- src/server/live/native-media-adapters.ts implements NativeSfuControlAdapter, NativeSignalingTokenAdapter and NativeRelayCredentialAdapter. NativeSfuControlAdapter also exposes attestRoom() for the node's signed attestation endpoint.
- src/server/live/native-live-ports.ts composes the adapters behind SfuControlPort, SignalingTokenPort and RelayCredentialPort.
- Control-plane cryptography uses WebCrypto so the adapters can run in the Cloudflare Worker control plane without Node crypto imports. The TypeScript LiveLifecycle now represents canonical session states; LegacyLiveStreamLifecycle remains the explicit legacy projection type.
- The existing signal-token route now uses EdDSA and the existing live_authorize_signaling and live_audit_signaling_token RPCs.
- Supabase authorization/audit uses the authenticated user's JWT and auth.uid(); the media node never receives a Supabase credential.

## 2. Wire and authorization contracts

### WebSocket

The node now speaks the existing LiveSignalClient protocol:

- Subprotocols: degame.live.v1 and bearer.<JWT>.
- Authentication is performed during the WebSocket upgrade, not with a separate first-frame auth message.
- Every message uses version 1 and binds sessionId, roomId, peerId, sentAt and payload.
- Server sends health and an initial offer; publisher/viewer clients answer.
- Client ICE candidates, ping, pong and ICE restart are session/participant-bound.
- Server emits offer, ICE candidate, health, track-added, track-removed and peer-left events supported by the existing client parser.

### Signaling JWT

- EdDSA (Ed25519), issuer degame-control, audience degame-native-media.
- Claims bind subject, role, room_id, session_id, jti, iat and exp.
- TTL is 60–120 seconds to match the existing live_audit_signaling_token database contract.
- The API first calls live_authorize_signaling using the authenticated user context, signs the token, then records jti through live_audit_signaling_token before returning it.
- The control-plane private key is DEGAME_SIGNALING_PRIVATE_KEY. The media node receives only DEGAME_SIGNALING_PUBLIC_KEY.

### Node attestation

- The node signs the existing 45-second HMAC attestation claim shape.
- Tests verify the signed claims using the existing shared live-sfu-attestation verifier.
- The DeGame control plane forwards the claims/signature to the existing Edge Function; only that Edge Function holds Supabase service-role credentials and calls live_attest_sfu_ready.

### TURN

- NativeRelayCredentialAdapter issues role-authorized coturn REST HMAC-SHA1 credentials with bounded expiry.
- TURN secret stays in the API/coturn trust boundary, not in the media node.
- Actual coturn deployment and end-to-end ICE traversal remain open.

## 3. Emergency room and participant control

Participant moderation maps to authenticated POST /v1/rooms/:roomId/participants/:participantId/remove.

SfuControlPort.closeRoom() maps to authenticated POST /v1/rooms/:roomId/close. The room transitions to closing before the node closes participant sockets and peer connections, removes tracks, marks the room closed and retains an idempotency tombstone.

This implements the media-node close operation only. The complete Stage 3A takedown sequence remains a DeGame control-plane orchestration responsibility: durable deny-new-auth marker, closeRoom, ingest revocation, relay stop, playback revocation, realtime broadcast and durable audit.

## 4. Verification evidence

The native media test suite reports 12 passed, 0 failed. Coverage includes:

1. EdDSA token signature, scope and TTL verification.
2. Native SFU attestation accepted by the existing live-sfu-attestation verifier.
3. Room creation, publisher/subscriber authorization, track forwarding and idempotent close.
4. Wrong session binding, replayed token and publisher-capacity rejection.
5. HMAC-authenticated HTTP control API, attestation and close.
6. Control signature binding to timestamp, body, method/path and one-time nonce.
7. Control-plane authorization callback and token audit.
8. Coturn REST credential HMAC-SHA1 and authorization.
9. Media-node rejection of Supabase privileged credentials.
10. User-scoped live_authorize_signaling and live_audit_signaling_token callbacks.
11. Native adapter composition behind existing ports.
12. Actual Werift publisher-to-subscriber WebRTC track forwarding using the existing LiveSignalClient wire protocol.

Additional checks:
- npm run typecheck — PASS.
- npm run typecheck:native-media — PASS.
- ESLint on all modified TypeScript files — PASS.
- npm run build — PASS, exit 0.
- git diff --check — PASS.
- Existing live P2, attestation, P4 and live-contract test suites — PASS.

## 5. Explicit remaining work

### Local signaling transport hardening — 2026-12-31

The native signaling endpoint now adds the following local, per-connection protections:

- A token-bucket limiter defaults to a 60-message burst and refills at 12 messages/second. Both thresholds are validated runtime configuration (DEGAME_SIGNALING_RATE_LIMIT_CAPACITY, DEGAME_SIGNALING_RATE_LIMIT_REFILL_PER_SECOND).
- The inbound promise queue is bounded per socket (default 128 pending messages; DEGAME_SIGNALING_MAX_PENDING_MESSAGES).
- Rate-limit and queue overflow close with 4429; invalid signaling envelopes close with 4400; expired/inactive grants close with 4401.
- UTF-8 message size is checked against the 64 KiB application ceiling; WebSocket maxPayload remains 64 KiB and compression remains disabled.
- Inbound signaling remains serialized behind grant-backed participant join. A socket that disconnects while join is pending is removed immediately after the join settles, preventing an orphaned participant.
- Local native media tests cover burst rejection, queue overflow, invalid-envelope denial and disconnect-during-join cleanup.

These are node-local controls only. They do not provide shared per-IP admission control, cross-node rate limiting, durable JTI replay protection, distributed room state or deployed runtime certification.

Stage 3B is not production complete:

- Room state and consumed-token replay state are in-process only. Add shared durable state and multi-node placement/revocation before horizontal scale.
- Implement per-viewer simulcast layer selection, congestion adaptation and multi-encoding bitrate control. Current implementation forwards audio/video tracks and transceivers; it does not yet select simulcast layers per viewer.
- Deploy and test coturn; verify ICE traversal across restrictive NATs and mobile networks.
- Wire the Native port set into the Admin Vault/capability registry and the live-session orchestration path. The existing media-provider-control create_live path still returns 503 and is intentionally not bypassed until Native room creation, attestation and lifecycle reconciliation are connected end to end.
- Run real browser, mobile-device and OBS interop tests, network impairment, node restart/recovery and load/soak tests.
- Implement the full durable emergency-takedown outbox and all-adapter revocation sequence.
- Complete operational monitoring, capacity model and Stage 3I certification.

## 6. Release locks

- No production DDL or live Supabase writes were performed for Stage 3B.
- No media node or Cloudflare Worker was deployed.
- Live Supabase project dxijsbbdtwtbwdaajiyn remains authoritative.
- Paystack remains disabled.
- Public live email routing remains disabled.
- Public LIVE remains NO-GO.
- No third-party live provider is selected as primary.
