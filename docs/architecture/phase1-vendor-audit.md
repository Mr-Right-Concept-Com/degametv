# DeGame Phase 1 — Vendor Dependency Audit

**Status:** Source-level inventory and target classification; runtime verification pending.  
**Scope:** `main`; DeGame (`degame.tv`). This audit is deliberately conservative: it records observed integration surfaces and classifies migration direction without claiming every call site has been exhaustively enumerated by runtime tracing.

## Classification

- **Control Plane** — canonical identity, policy, configuration, provider registry, secret references, or product control data that DeGame intentionally retains as an authority.
- **Portable Adapter** — an implementation behind a DeGame-owned port; replaceable without changing domain workflows.
- **Migration Target** — direct vendor coupling to progressively move behind a port or API boundary. Do not remove until consumers and RLS behavior are verified.

## Inventory

| Surface | Observed coupling / evidence | Class | Phase 1 disposition |
|---|---|---|---|
| Supabase Auth | `src/integrations/supabase/client.ts` creates the shared browser client; persisted/refreshing browser session is the current identity UX. | Control Plane | Preserve canonical Auth session. Server must validate JWT before privileged backend data access. |
| Supabase browser data | Shared Supabase JS client is used for browser data operations across existing application code. | Migration Target | Inventory individual consumers; retain approved public/least-privilege RLS reads during staged migration. Move business-critical mutations and privileged operations behind DeGame APIs. |
| Supabase PostgreSQL | Existing project is canonical PostgreSQL 17.6; RLS and database policies are security boundary. | Control Plane | Keep existing schema and RLS authoritative. Hyperdrive is transport, not a new source of truth. |
| Supabase Edge Functions | Existing deployed function fleet and shared helpers implement domain workflows/webhooks. | Migration Target | Keep deployed behavior stable. Reconcile source/deployed hashes and route ownership before moving functions to Workers. |
| Provider registry / bindings | Existing `service_provider_bindings`, provider catalog and secret-version/reference model; Paystack binding observed disabled/non-live. | Control Plane | Reuse these. No second registry, credential table, or provider-name branching in domain logic. |
| Vercel | Existing deployment history and hosting assumptions; current app is TanStack Start/Nitro, not proven portable to Workers unchanged. | Migration Target | Keep Vercel as an optional deployment target until domain, DNS, environment, build and runtime parity are verified. Do not make Vercel the domain/API authority. |
| Node.js / Nitro | `vite.config.ts` configures Nitro output under `dist`; package scripts start/preview `dist/server/index.mjs`. | Portable Adapter | Preserve this portable Node target. Isolate Node built-ins and runtime-specific bindings behind server adapters. |
| Browser environment | `import.meta.env.VITE_*` public config and browser Supabase client. | Migration Target | Public values only. No secrets, service-role keys, Hyperdrive credentials or provider credentials in browser bundles. |
| Object storage | Existing Supabase/storage SDK and storage consumers require call-site inventory. | Migration Target | Route future domain storage use through `ObjectStoragePort`; preserve existing object keys, access policies and signed URL semantics during migration. |
| Cloudflare R2 | New adapter slot; no existing DeGame R2 binding assumed. | Portable Adapter | Bind only a separately provisioned `degame-*` bucket. No AEELATO bucket reuse. |
| Media / VOD | Existing media ingest, storage and delivery adapters/functions; provider-specific implementation must stay behind the media capability contract. | Migration Target | Reconcile existing media port and consumers before routing to Cloudflare Stream. |
| Live media | First-party `services/degame-sfu` Go/Pion service exists; source explicitly documents runtime and ICE/recovery gaps. | Portable Adapter | Keep as a replaceable SFU adapter. Cloudflare Realtime is a separate provider slot, not a replacement claim. Public LIVE remains NO-GO. |
| Cloudflare Workers | New runtime target only; no DeGame Worker assumed deployed. | Portable Adapter | Separate config and `degame-*` bindings; do not mutate AEELATO Workers. |
| Cloudflare Hyperdrive | New PostgreSQL transport slot; no existing DeGame config assumed. | Portable Adapter | Requires separately reviewed least-privilege DB role and verified RLS context. No production role creation in Phase 1. |

## Architecture rules

1. Domain services depend on DeGame-owned capability ports, never provider SDKs, URLs, credentials, bucket names or provider-specific database tables.
2. Reuse the existing Provider Fabric registry, binding and secret-reference model. Adapter catalogue is code-owned/allowlisted; database configuration selects among known adapters and never imports arbitrary modules.
3. Supabase Auth remains the identity authority for this phase. A backend validates the bearer JWT using the configured project/JWKS verification mechanism before opening a user-scoped transaction.
4. PostgreSQL connection pooling is safe only when every request's role and claims are transaction-local and the transaction is always committed/rolled back before releasing the connection.
5. Never use `postgres`, `service_role`, table ownership, superuser or `BYPASSRLS` for the request-scoped adapter.
6. Storage and media migration is incremental: preserve object identity, ACL semantics, playback entitlement checks, webhook verification, retention and deletion behavior.
7. Paystack remains disabled. No checkout, payout, provider activation or customer financial mutation is part of Phase 1.

## Known limitations / evidence still required

- Exhaustive import/call-site counts and exact path-by-path Supabase/Vercel/storage usage require repository-wide code search and local static tooling; this document is not a claim those counts have been produced.
- Existing data access may include direct Supabase SDK consumers not listed individually above.
- Hyperdrive role grants must be reconciled against the actual schema, views, functions, sequences, RLS policies and future migrations before DBA approval.
- Workers compatibility, Node/Nitro parity, R2 object semantics, Stream/Realtime capabilities and cost limits require isolated verification.
- No production schema/role changes, provider activation, Cloudflare resource creation or deployment are authorized by this audit.
