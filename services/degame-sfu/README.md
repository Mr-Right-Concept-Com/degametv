# DeGame SFU

**Status: first-party WebRTC forwarding skeleton committed; NOT production-ready or runtime-certified.**

## Implemented source

- Go service using Pion WebRTC (protocol library, not a hosted streaming service or MediaMTX).
- HS256 signaling JWT validation for `sub`, `role`, `room_id`, `session_id`, `jti` and `exp`; publisher and subscriber roles are separated.
- Publisher offer/answer endpoint and subscriber offer/answer endpoint.
- RTP forwarding using `TrackLocalStaticRTP`; no transcoding is performed.
- Authenticated `GET /healthz`.
- Server-to-server readiness claims signed with HMAC-SHA256 and sent to the DeGame attestation control plane. The control plane performs verification and atomic nonce persistence before invoking the service-role RPC.

## Runtime configuration

- `DEGAME_LIVE_SIGNALING_HMAC_SECRET` — HS256 signing key, at least 32 characters.
- `DEGAME_SFU_HEALTH_TOKEN` — health endpoint bearer token, at least 32 characters.
- `DEGAME_SFU_NODE_ID` — unique operator-assigned node identifier.
- `DEGAME_SFU_ATTESTATION_SECRET` — server-only HMAC-SHA256 key shared with the control plane, at least 32 characters.
- `DEGAME_SFU_ATTESTATION_URL` — private control-plane endpoint.
- `DEGAME_SFU_ADDR` — optional listen address (default `:8080`).

Never put these secrets in a browser bundle or repository. The SFU is a dedicated media-node service; Vercel and Supabase are not in the RTP/RTCP packet path.

## Current limitations / acceptance still open

This is the first runnable source slice, not a complete hardened SFU. The initial signaling API uses SDP offer/answer with gathered ICE candidates; trickle ICE, DTLS/SRTP interoperability tests, late-subscriber renegotiation, publisher reconnect, explicit room teardown, simulcast layer selection, quotas, rate limiting, regional routing, metrics, TLS termination and load testing remain. Subscribers must currently join after publisher media tracks are available. The health endpoint is authenticated but must be exposed only through private/operator networking.

## Build and runtime

Run `go test ./...` and `go build ./...` from this directory. No claim of compilation, deployment or real browser media forwarding is made until those commands and browser-to-browser media tests have actually run.
