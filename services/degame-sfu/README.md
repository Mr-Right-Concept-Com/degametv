# DeGame SFU

**Status: first-party Pion WebRTC service source and local container recipe committed; NOT runtime-certified or approved for public LIVE.**

## Implemented source

- Go service using Pion WebRTC (protocol library, not a hosted streaming service or MediaMTX).
- HS256 signaling JWT validation for `sub`, `role`, `room_id`, `session_id`, `jti` and `exp`; publisher and subscriber roles are separated.
- Publisher offer/answer endpoint and subscriber offer/answer endpoint.
- RTP forwarding using `TrackLocalStaticRTP`; no transcoding is performed.
- Authenticated `GET /healthz` reports `ok`, `ready`, `service`, `node_id`, and the HMAC-SHA256 attestation claim contract. This is process/configuration readiness, not proof that a specific room has attested.
- Server-to-server readiness claims signed with HMAC-SHA256 and sent to the DeGame attestation control plane. The control plane verifies the claims and performs atomic nonce persistence before invoking the service-role RPC.
- Pion ephemeral UDP port range is constrained to 10000–10100 to match the local Compose port mapping.
- Publisher disconnect/failure closes its subscriber peers and clears the room tracks; subscriber disconnect/failure removes that peer. Empty rooms are removed.

## Runtime configuration

- `DEGAME_LIVE_SIGNALING_HMAC_SECRET` — HS256 signing key, at least 32 characters.
- `DEGAME_SFU_HEALTH_TOKEN` — health endpoint bearer token, at least 32 characters.
- `DEGAME_SFU_NODE_ID` — unique operator-assigned node identifier.
- `DEGAME_SFU_ATTESTATION_SECRET` — server-only HMAC-SHA256 key shared with the control plane, at least 32 characters.
- `DEGAME_SFU_ATTESTATION_URL` — private control-plane endpoint.
- `DEGAME_SFU_ADDR` — optional listen address (default `:8080`).

Never put these secrets in a browser bundle or repository. The SFU is a dedicated media-node service; Vercel and Supabase are not in the RTP/RTCP packet path.

## Known gaps — do not treat as production complete

- **ICE trickling is not implemented.** The current API waits for ICE gathering and returns a complete SDP answer. A future version must add authenticated candidate exchange, candidate validation, end-of-candidates handling and renegotiation tests.
- **Disconnect cleanup is basic.** Failed/closed/disconnected publisher peers close current subscribers and remove tracks; subscriber peers are removed individually. Grace-period recovery, explicit authenticated room teardown, stale-room sweeps and race-tested reconnect behavior remain unimplemented.
- Late-subscriber renegotiation after tracks are added, DTLS/SRTP interoperability, TURN credential injection into Pion, simulcast layer selection, quotas, rate limiting, regional routing, metrics, TLS termination and load testing remain acceptance gaps.
- `/healthz` is a node-level readiness/configuration probe. It does not attest a session or replace `live_attest_sfu_ready(...)`. The signed session readiness request remains the authoritative room/session signal.

## Local build and run

From repository root, copy `services/.env.live.example` to `services/.env.live`, replace every placeholder with independently generated secrets and a real Supabase Edge Function URL, then run:

```sh
docker compose -f services/docker-compose.live.yml up --build
```

The Compose file maps the configured Pion UDP range (10000–10100), the SFU API (8080), relay credential API (8081), and coturn listener/allocation ports. For external browser clients, configure public DNS, firewall/NAT and coturn external address to match the URLs in `DEGAME_TURN_URLS`; the example hostname is intentionally non-routable.

## Verification

Run `go test -v ./...` and `go build ./...` from this directory, or dispatch `.github/workflows/degame-live-ci.yml`. No claim of compilation, Docker startup, deployment or real browser media forwarding is made until those checks have actually run.


## CI dependency-lock capture

The GitHub Actions workflow supports a maintainer-only checksum capture run. On GitHub, open **Actions → DeGame Live CI → Run workflow**, select `main`, set **Generate SFU go.sum artifact** to `true`, and run it. Download the `degame-sfu-go-sum` artifact from that run, place the generated `go.sum` beside this module's `go.mod`, and commit the exact generated file to `main`. Do not hand-edit or synthesize checksum entries.

For ordinary runs, the SFU job downloads dependencies, verifies downloaded module checksums, and runs tests/build with `-mod=readonly`. The workflow also validates Compose and builds both media Docker images without pushing them.

**Current signaling status:** the authenticated WebSocket protocol at `/ws/signal` is not implemented yet. The existing `/v1/publish` and `/v1/subscribe` HTTP SDP endpoints remain in this revision; do not represent them as ICE-trickling WebSocket signaling. Public LIVE remains NO-GO.
