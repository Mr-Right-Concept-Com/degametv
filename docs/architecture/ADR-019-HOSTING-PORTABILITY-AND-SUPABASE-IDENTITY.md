# ADR-019 — Hosting portability and canonical Supabase identity

**Status:** Accepted  
**Date:** 2026-12-18  
**Scope:** Application runtime, hosting/deployment boundaries, and authentication reuse.

## Decision

DeGame is a portable application, not a product of any hosting vendor. Hosting and deployment are infrastructure choices that must be replaceable or removable without changing product behavior, routing, identity, data contracts, or provider integrations.

### 1. Portable application runtime

- TanStack Start owns application routing, SSR and document rendering.
- Nitro owns the server runtime and emits a portable Node server as the baseline deployment artifact.
- The baseline start command is `node .output/server/index.mjs`; the build is `npm run build`.
- A compatible Node host, VM, container, or platform may run this artifact. A platform-specific Nitro preset may be selected at build time only when needed.
- Keep platform-specific deployment files, adapters, environment mappings and operational instructions outside the core product contract. Their removal must not break local development, CI build, SSR, PWA, or application runtime.
- No vendor SDK, host-specific runtime API, deployment URL, build service, proprietary function binding, or host-specific auth integration may be required by product code.
- Do not use one hosting vendor's deployment status as a product release gate. Verify the portable artifact independently; verify a specific host only when that host is intentionally selected for an actual release.

### 2. Canonical identity and session

- Reuse the existing DeGame Supabase project and its existing Supabase Auth users, sessions, policies, claims and authorization contracts.
- The existing shared `@supabase/supabase-js` client remains the only browser auth client. Existing AuthProvider, route guards and role checks continue to consume it.
- Do not create a second auth provider, user table, identity registry, session broker, token store, or parallel login lifecycle.
- Supabase URL and publishable key are injected through environment configuration; no project URL or key is hardcoded.
- Use Supabase Auth's standard browser session persistence. Editor/preview-specific session brokering is not part of DeGame's product contract and must not be required on a deployed host.
- SSR/server-side authorization must validate Supabase-issued identity using supported Supabase mechanisms; never trust client-provided role flags or unsigned claims.

### 3. Provider and infrastructure separation

- Database, auth, payments, email, media, storage, analytics, AI and other external services continue through their existing contracts/adapters and runtime configuration.
- Hosting is not another business provider and must not be represented as a payment/media/etc. provider binding.
- No provider secrets are embedded in source, image assets, generated route modules, or build-time client bundles. Only explicitly public configuration may use `VITE_*` variables.
- A host adapter may map secrets and runtime variables into the portable process, but must not change the product's provider registry or domain model.

### 4. Acceptance checks

1. Clean install, typecheck, production build and Nitro SSR/PWA smoke pass without any hosting-vendor account or CLI.
2. The generated Node server starts in a clean Node/container environment using only documented runtime environment variables.
3. Deep links, SSR, public homepage prerender, service worker and manifest work without vendor-specific rewrites.
4. Protected routes remain runtime-rendered and continue to use the existing Supabase session and authorization guards.
5. Removing all optional host-specific files and credentials does not break build, start, authentication, navigation or application behavior.
6. Authenticated viewer, creator and admin E2E use dedicated test identities in the existing Supabase auth project/environment; production credentials are never used in CI.

## Implementation notes

- `vercel.json` is not a required application artifact and must not be used to define the canonical framework/runtime.
- The previous Vercel Ignored Build Step cancellation is an external hosting configuration issue, not an application defect or release blocker.
- The existing Supabase project `dxijsbbdtwtbwdaajiyn` remains the canonical identity/backend project. No production schema, auth user, session, policy, migration, wallet, ledger or provider configuration is changed by this ADR.
- The portable baseline remains TanStack Start + Nitro + Node. Additional host adapters are optional, isolated and replaceable.
