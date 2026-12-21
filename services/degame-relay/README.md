# DeGame Relay

**Status: architecture scaffold — not yet a runnable or production-ready STUN/TURN service.**

Owns STUN discovery and TURN relay on dedicated UDP/TCP media nodes. TURN credentials must be ephemeral, session/participant scoped, short-lived and HMAC-derived. Shared static TURN passwords and public unauthenticated relay are prohibited.

Acceptance requires ICE host/srflx/relay coverage, UDP and TCP/TLS relay, credential expiry, allocation quotas, abuse controls, regional health and reconnect tests.
