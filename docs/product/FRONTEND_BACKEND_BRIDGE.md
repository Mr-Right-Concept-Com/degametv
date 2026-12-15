# DeGame Frontend–Backend Separation and Experience Bridge

**Status:** Mandatory target architecture. This document defines the decoupling boundary; it does not claim that the current SPA and Supabase-backed implementation have already been separated.

## 1. Goal

DeGame must be deployable as independently hosted surfaces that communicate through a stable, documented DeGame API and event bridge.

The frontend must not depend on a specific backend vendor, database schema, provider SDK, or hosting platform. The backend must not depend on the frontend framework, route structure, or hosting provider.

A marketing site may be built and hosted independently (including a CMS such as WordPress or a static/React site), then connected to DeGame services through the same controlled API bridge—similar in concept to a hosting company's marketing storefront integrating with a separate billing/provisioning system. The bridge is DeGame-owned; it is not a direct coupling to WHMCS, WordPress, Supabase or another vendor.

## 2. Target topology

```
Marketing surface (CMS / static site / separate frontend host)
        | public, versioned DeGame API
        v
Public Experience API / API Gateway
        |
        +---- Catalogue, schedule, channels, public pricing
        +---- Checkout session creation
        +---- Guest ticket/pass access
        |
Viewer Web/PWA (independently hosted)
        | authenticated, versioned DeGame API
        v
API Gateway / Backend-for-Frontend (BFF)
        |
        +---- Identity & session boundary
        +---- Domain application services
        +---- Provider Fabric (adapters + routing)
        +---- Authorisation / policy
        +---- Event/outbox bridge
        |
        v
Canonical domain data + jobs/workflows + media services

Creator Studio (independently deployable surface) ----^
Admin Mission Control (separately protected surface) --^
Mobile clients ---------------------------------------^
```

The gateway/BFF is a stable application boundary, not a second business-logic layer. Domain rules live in backend domain services and are shared across clients.

## 3. Frontend responsibilities

Frontend surfaces own:
- presentation, navigation, interaction and accessibility;
- local view state and cache invalidation;
- form-level validation for usability (server validation remains authoritative);
- public-safe runtime configuration;
- authentication UX using supported DeGame identity flows;
- calling typed DeGame API clients;
- rendering backend-authoritative state and errors.

Frontend surfaces MUST NOT:
- access database tables directly;
- contain service-role keys, provider credentials, Vault references or webhook secrets;
- call payment/video/email/AI vendor SDKs directly;
- calculate authoritative prices, fees, commissions, wallet balances, ticket validity or entitlements;
- decide privileged roles, creator approval, payout eligibility or playback access;
- embed provider-specific webhook or business state handling;
- treat hidden UI controls as authorisation.

Existing direct Supabase browser access is a migration concern: inventory each consumer, move privileged and business-critical operations behind backend domain APIs, and retain only explicitly approved public/least-privilege data access during a staged transition. Do not break auth, realtime or existing clients with a blanket rewrite.

## 4. Backend responsibilities

Backend owns:
- identity, session verification, RBAC and tenant/ownership checks;
- domain workflows and authoritative validation;
- pricing, order/payment orchestration and reconciliation;
- tickets, entitlements, wallet, immutable ledger and settlement;
- content/event lifecycle and publication policy;
- provider selection and all vendor calls through Provider Fabric;
- webhook signature validation, deduplication and domain event processing;
- secrets and runtime configuration;
- audit, rate limits, quotas, abuse controls and observability.

The backend exposes DeGame domain resources and actions, not raw database CRUD or provider passthrough endpoints.

## 5. Stable API bridge

Create one canonical API contract catalogue, preferably OpenAPI for HTTP and AsyncAPI or a documented event schema for asynchronous events. It is versioned independently of frontend release cadence.

API rules:
- domain-oriented resources and commands, not vendor-shaped endpoints;
- explicit versioning and compatibility/deprecation policy;
- Zod (or the repository's canonical validator) schemas shared/generated from the contract source;
- typed generated clients for web, Studio, admin and mobile;
- consistent success/error envelope, pagination, filtering and request IDs;
- idempotency keys for mutations that create payments, orders, tickets, payouts or external side effects;
- server-side authorisation on every request;
- CORS allowlist per environment and registered surface; never wildcard credentialed requests;
- rate limits and abuse controls per user, tenant, IP and operation;
- request/trace IDs propagated through gateway, domain service, adapter and event;
- no provider credentials or private infrastructure URLs in public responses.

Public API examples (illustrative contract names, not claims that routes already exist):
- `GET /api/v1/public/home`
- `GET /api/v1/public/catalogue`
- `GET /api/v1/public/events/{eventId}`
- `GET /api/v1/public/channels/{channelSlug}`
- `POST /api/v1/checkout/sessions`
- `GET /api/v1/viewer/passes`
- `POST /api/v1/guest/access/claim`
- `POST /api/v1/studio/content`
- `POST /api/v1/studio/broadcasts`
- `GET /api/v1/admin/provider-bindings` (privileged, audited).

Final paths must be reconciled with existing Edge Functions and routes before implementation; do not introduce duplicate endpoints where a canonical endpoint already exists.

## 6. Authentication and cross-origin trust

- Use DeGame identity as the authority; frontend hosts are clients, not identity providers.
- Prefer secure, HTTP-only, same-site cookies when the domain topology permits. Where cross-site clients require tokens, use short-lived access tokens, refresh rotation and PKCE; never persist privileged tokens in local storage.
- Register each frontend origin as a client with environment-specific redirect URIs and CORS rules.
- Support custom domains through an explicit domain registry and verification lifecycle.
- Do not trust a tenant, role, creator ID or user ID supplied by the browser without server-side resolution.
- Guest checkout uses short-lived, scoped, revocable access credentials and must not grant account privileges.
- Studio/Admin surfaces require stronger session policy and server-enforced step-up for sensitive actions.

## 7. Runtime configuration and independent hosting

The frontend is a static/client artifact that can be hosted independently of the backend. It receives only safe public configuration at runtime, for example:
- API base URL;
- public site/app origins;
- public feature flags;
- public branding/theme configuration;
- public telemetry endpoint and sampling policy.

Prefer a validated runtime configuration document (for example `/runtime-config.json` or an injected bootstrap object) served by the hosting layer. Build-time environment variables may be used for local development, but changing the backend origin, public brand configuration or environment must not require recompiling the frontend.

Never place secrets in runtime config. Do not hardcode backend provider endpoints in frontend bundles.

Separate deployment units:
1. Marketing website: static/CMS hosting; public API only.
2. Viewer app/PWA: static hosting/CDN; authenticated DeGame API.
3. Creator Studio: same API, separately deployable and optionally separate origin.
4. Admin: same API, separately protected origin and stricter access controls.
5. Backend/API: independently deployed runtime and worker services.
6. Media delivery: provider-independent playback URL/session issued by backend policy.

A single monorepo is acceptable; deployment boundaries do not require separate repositories. Use separate build targets/workspaces only where they improve independent release and security.

## 8. CMS and external storefront integration

A third-party CMS may own page composition, SEO content and campaign publishing. DeGame remains the system of record for events, inventory, prices, checkout, tickets, entitlements, creators, payments and financial records.

CMS integration pattern:
1. CMS renders marketing content and calls public DeGame APIs for current catalogue/event data.
2. CTA sends the visitor to a DeGame-hosted checkout/session URL or invokes a narrowly scoped checkout-session API.
3. DeGame backend calculates price and creates the canonical order/payment session.
4. Payment adapter processes the payment; verified provider event updates DeGame's canonical transaction.
5. DeGame issues the canonical ticket/pass and sends transactional email via its notification service.
6. CMS may receive signed, minimal content/status events for page refresh or analytics; it cannot issue tickets or mark payments successful.
7. Viewer enters the independently hosted DeGame watch experience using a scoped pass/session validated by backend.

Never expose provider secret keys or let a CMS write payment/ticket state directly. A WordPress plugin, WHMCS connector or other integration is an optional client adapter—not a dependency of DeGame's core. DeGame must remain operable if that CMS/billing system is replaced or removed.

## 9. Events and realtime bridge

Use domain events/outbox for cross-surface updates:
- event scheduled/published/cancelled;
- ticket issued/refunded/revoked;
- payment reconciled;
- stream started/ended;
- replay ready/expired;
- creator approved/suspended;
- provider health/degradation (internal only).

Events are versioned, signed where crossing trust boundaries, deduplicated and delivered at least once. Consumers must be idempotent. Do not make frontend state or third-party CMS webhooks the source of truth.

Realtime transport (SSE/WebSocket/realtime service) is an interchangeable adapter behind a DeGame realtime contract. Polling fallback is allowed for public pages where realtime is not essential.

## 10. SEO, analytics and content ownership

- Public marketing routes must render crawlable metadata and content; do not require authenticated app JavaScript to index core marketing copy.
- CMS content and DeGame transactional records have clear ownership; synchronisation is directional and explicit.
- Analytics events use DeGame's event taxonomy and consent policy. Marketing tools receive only approved events and never financial/identity secrets.
- Media and image URLs are short-lived/signed where private; public assets use controlled CDN URLs.
- Preserve canonical URLs, redirects and structured metadata across host migration.

## 11. Migration sequence

1. Inventory direct database/client SDK use, Edge Function calls, auth, realtime, storage and environment references.
2. Classify each frontend call as public read, user action, privileged operation, realtime or file transfer.
3. Define canonical API contracts around existing domain services and functions; reuse before adding.
4. Implement typed API client and a compatibility bridge.
5. Move payment, ticket, playback, verification, wallet, admin and provider operations behind backend APIs first.
6. Move public catalogue and schedule reads behind stable public APIs where needed for CMS and multi-host clients.
7. Add runtime config, origin registry, CORS and client registration.
8. Migrate one journey at a time; run browser/API contract tests against both old and new paths.
9. Remove direct browser database access only after consumer mapping, test coverage and compatibility windows prove safe.
10. Deploy marketing, viewer, Studio, Admin and backend independently; verify rollback and domain ownership.

## 12. Definition of done

- Marketing site, viewer app, Studio, Admin and backend can be deployed independently.
- Changing backend host does not require frontend source edits or rebuild.
- No frontend package imports a provider SDK or privileged backend/database client for business-critical mutations.
- All privileged and financial actions are server-authoritative.
- A CMS can list public DeGame content and initiate checkout without owning transaction truth.
- A CMS or billing vendor can be replaced without rewriting DeGame domain workflows.
- API contracts, auth, CORS, rate limits, events, versioning and observability are tested.
- At least one independent frontend host and backend environment pass end-to-end integration tests.
