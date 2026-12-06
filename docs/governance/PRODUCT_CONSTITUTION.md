# DeGameTV Product Constitution

## Identity
A unified creator platform, virtual cinema, live-broadcasting network and cinematic distribution infrastructure. It natively absorbs Spixie capabilities; it is not a collection of disconnected products.

## Industry
Digital entertainment, creator economy, cinema, video-on-demand, live broadcasting and media distribution.

## Product scope
Catalogue and discovery; creator onboarding and Studio; media ingestion, processing, QC and publishing; live broadcast provisioning; paid live access and replay; ticketing and entitlements; storefront and commerce; payments and provider reconciliation; secure playback, DRM/geo policy where legally supported; notifications; analytics; provider registry/Vault; admin and operations; web/PWA and native clients; distribution hostname and release lifecycle.

## Non-negotiable invariants
Canonical catalogue, event, ticket, payment, entitlement, ledger, notification and provider systems must be reused; no duplicate domain systems. A creator receives Studio access only after ordinary registration, application, verification and approval. Payment-confirmed entitlements only; provider-confirmed live lifecycle; signed webhook/status reconciliation; protected playback; no fake integrations or fabricated revenue/views. Providers, domains, branding and credentials are configuration, never hardcoded. Preserve portability of customer content/data and do not claim production readiness without end-to-end evidence.

## Architecture doctrine
- Preserve existing canonical systems; audit before adding or replacing services.
- Keep business capabilities separate from replaceable infrastructure and provider adapters.
- Validate all external inputs at trust boundaries; enforce authorization server-side.
- No hardcoded credentials, fake integrations, fabricated data or unsupported completion claims.
- Maintain migration safety, tenant isolation where applicable, auditability and recoverable state transitions.
- Record unresolved owner, provider, legal and commercial decisions as blockers; do not silently assume approval.

## Product boundary
Do not import another portfolio product's architecture or silently merge product identities. Shared infrastructure may be reused only through explicit, versioned contracts.

## Change authority
Material changes to mission, scope, rights, money movement, identity, security, provider activation or product boundaries require an ADR and explicit owner decision where appropriate.