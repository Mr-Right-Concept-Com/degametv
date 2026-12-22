# DeGame Relay

**Status: ephemeral TURN credential service implemented; no STUN/TURN packet relay daemon is included or certified.**

## Implemented source

- Go `RelayCredentialPort` interface and HMAC-derived TURN REST adapter compatible with coturn's time-limited credential convention.
- Subject-scoped usernames with expiry timestamps and HMAC-SHA1 credentials.
- Authenticated `GET /healthz` and `POST /v1/credentials`.
- Strict 60–3600 second TTL and subject validation.
- Configured STUN/TURN URLs are returned to the trusted caller; credentials are never static in the browser or committed to source.

## Runtime configuration

- `DEGAME_TURN_SHARED_SECRET` — shared TURN REST secret, at least 32 characters.
- `DEGAME_RELAY_API_TOKEN` — private service-to-service API bearer token, at least 32 characters.
- `DEGAME_TURN_URLS` — comma-separated STUN/TURN URLs from operator configuration.
- `DEGAME_RELAY_ADDR` — optional listen address (default `:8081`).

## Important boundary

This service issues ephemeral credentials; it does **not** implement STUN discovery or TURN packet forwarding. A separately operated self-hosted TURN daemon (for example, coturn) must be configured with the same secret, network ports, TLS certificates, allocation quotas and abuse controls. The relay service and TURN daemon must run on dedicated media infrastructure, not Vercel or Supabase.

## Verification

Run `go test ./...` and `go build ./...` from this directory. Real ICE host/srflx/relay coverage, UDP and TCP/TLS allocation, credential expiry against the TURN daemon, quotas, regional health and reconnect tests remain external acceptance gates.
