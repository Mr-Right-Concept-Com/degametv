# DeGame Relay

**Status: ephemeral TURN credential service implemented; local coturn container recipe added; not public-runtime certified.**

## Implemented source

- Go `RelayCredentialPort` interface and HMAC-derived TURN REST adapter compatible with coturn's time-limited credential convention.
- Subject-scoped usernames with expiry timestamps and HMAC-SHA1 credentials.
- Authenticated `GET /healthz` and `POST /v1/credentials`.
- Strict 60–3600 second TTL and subject validation.
- Configured STUN/TURN URLs are returned to the trusted caller; credentials are never static in the browser or committed to source.
- Reads `DEGAME_TURN_SHARED_SECRET`, falling back to `TURN_SHARED_SECRET` so the local Compose stack can share the exact same secret with coturn's `--use-auth-secret`.

## Runtime configuration

- `TURN_SHARED_SECRET` (or `DEGAME_TURN_SHARED_SECRET`) — shared TURN REST secret, at least 32 characters.
- `DEGAME_RELAY_API_TOKEN` — private service-to-service API bearer token, at least 32 characters.
- `DEGAME_TURN_URLS` — comma-separated STUN/TURN URLs reachable by browsers, not merely by containers.
- `DEGAME_RELAY_ADDR` — optional listen address (default `:8081`).

## Important boundary

The Go service issues ephemeral credentials; it does **not** implement STUN discovery or TURN packet forwarding. The Compose stack adds a separate self-hosted coturn daemon using the same shared secret. Production operation still requires public DNS, external IP/NAT configuration, TLS certificates for TURN/TLS, network firewall rules, allocation quotas, abuse controls and credential-expiry tests.

## Local build and run

From repository root, copy `services/.env.live.example` to `services/.env.live`, replace placeholders and set `DEGAME_TURN_URLS` to a publicly reachable TURN hostname. Then run:

```sh
docker compose -f services/docker-compose.live.yml up --build
```

## Verification

Run `go test -v ./...` and `go build ./...` from this directory, or dispatch `.github/workflows/degame-live-ci.yml`. Real ICE host/srflx/relay coverage, UDP and TCP/TLS allocation, credential expiry against coturn, quotas, regional health and reconnect tests remain external acceptance gates.
