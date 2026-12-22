# DeGame Phase 1 — Provider & Infrastructure Foundations

**Repository:** `Mr-Right-Concept-Com/degametv`  
**Target branch:** `main`  
**Audited HEAD:** `a036a04b2cdd4777ac66089ca04ea4dae3e5f890`  
**Canonical database:** Supabase PostgreSQL 17.6, project `dxijsbbdtwtbwdaajiyn`  
**Cloudflare target:** Mr Concept Com account `a58f82bfa63a446c060430770fd71a3a`  
**Disposition:** Phase 1 audit + review-only DB role proposal committed. Runtime adapter/config implementation remains blocked pending verified framework/runtime design and local execution.

## 1. Vendor dependency inventory

Classification:
- **Control Plane** — vendor-specific capability deliberately retained at an explicit boundary (identity, provider configuration, hosting binding).
- **Portable Adapter** — implementation is or should be replaceable behind a DeGame-owned port.
- **Migration Target** — direct coupling currently exists and needs controlled migration; do not remove until all consumers are reconciled.

| Surface | Current evidence / paths | Classification | Phase 1 disposition |
|---|---|---|---|
| Supabase Auth | `src/integrations/supabase/client.ts`, `auth-middleware.ts`, `client.server.ts`; `@supabase/supabase-js` | Control Plane | Preserve existing Auth user/session lifecycle. Do not replace identity. |
| Supabase browser data access | Shared browser client plus direct `supabase.from/rpc` usage throughout application/features | Migration Target | Inventory and route server-side persistence through DataAccessPort incrementally; browser Auth remains canonical. Direct browser DB calls must retain RLS and must not be mechanically moved to a privileged server client. |
| Supabase Edge Functions | `supabase/functions/**`, `supabase/config.toml`, deployed function contracts | Control Plane | Existing functions remain current business control plane until each workflow has a tested portable service/adapter replacement. |
| Supabase PostgreSQL | Canonical schema, RLS, RPCs, migrations; 120 public base tables observed, existing RLS enabled on the inspected production baseline | Control Plane → Portable Adapter | PostgreSQL is the data authority; Supabase is the current managed host. Hyperdrive adapter must set transaction-local JWT claims and SET LOCAL ROLE anon/authenticated. |
| Supabase service-role client | `src/integrations/supabase/client.server.ts` | Migration Target | Privileged client is server-only and bypasses RLS. Do not reuse its key/role for Hyperdrive. Keep only for narrowly authorized admin workflows while migration proceeds. |
| Supabase storage | S3-compatible adapter `supabase/functions/_shared/s3-compatible-storage-adapter.ts` and media worker paths | Portable Adapter | Preserve generic object-storage contract; add Cloudflare R2 implementation behind it, not vendor references in domain logic. |
| Vercel | Historical deployment references and hosting-specific configuration may exist; ADR-019 says no Vercel runtime dependency is required | Migration Target | No Vercel deployment is authorized in this phase. Preserve Node/Nitro artifact and remove host coupling only after exact source search. |
| Node/Nitro runtime | `vite.config.ts` uses Nitro and explicitly emits `dist/server/index.mjs`; package scripts `start`/`preview` use Node | Portable Adapter | Preserve as canonical portable deployment target. |
| Node-only APIs | `node:url` in Vite config; server modules use `process.env`; package requires Node >=22.22.0 | Migration Target | Keep Node-only build tooling/server implementation isolated; audit server modules before Workers compatibility claims. |
| TanStack Start / Nitro | `vite.config.ts`, `@tanstack/react-start`, `nitro` | Portable Adapter | Workers output requires an explicitly supported Nitro preset/build path and runtime tests. Do not assume Node output runs unchanged on Workers. |
| Cloudflare Workers | No DeGame `wrangler.toml` or Worker entrypoint found at audited HEAD; existing account scripts are AEELATO resources | Migration Target | Create isolated `degame-*` Worker/config only after compatible build entrypoint and exact bindings are proven. No AEELATO Worker reuse. |
| Cloudflare Hyperdrive | No Hyperdrive configuration exists in target account at audit time | Portable Adapter | Provision only after approved least-privilege role and secret handoff. No production DB role or Hyperdrive mutation in Phase 1 audit. |
| Cloudflare R2 | Target account has `aeelato-testing` bucket; no DeGame bucket exists | Portable Adapter | Create separate `degame-*` bucket after object-storage adapter contract tests. Never reuse AEELATO bucket. |
| Media / live plane | `src/lib/live/ports.ts` (per media-plane ADR); `services/degame-sfu`, `services/degame-relay`, recorder/transcoder services; media provider functions | Portable Adapter | Keep DeGame-owned media control and SFU as replaceable implementations. Cloudflare Stream/Realtime are adapter slots, not domain dependencies. |
| Payments | Existing specialized registry/adapters; Paystack binding exists but is disabled and unhealthy per provider audit | Control Plane | Leave Paystack disabled. Phase 2 only after credentials, sandbox and live merchant readiness verification. |
| Other providers | Generic Provider Fabric and Vault-backed runtime configuration; see `PROVIDER_ADAPTER_WIRING_AUDIT_20261220.md` | Portable Adapter | Continue requiring capability contracts, test/live separation, signature verification, idempotency and fail-closed health. |

### Key findings

1. The current codebase has a portable Node/Nitro output but no committed Cloudflare Worker config or DeGame Worker entrypoint.
2. The Supabase browser client is the canonical identity/session owner. A direct PostgreSQL adapter cannot replace browser Auth and must not bypass RLS.
3. The server-side Supabase admin client uses service-role credentials and is explicitly privileged. It is not an acceptable Hyperdrive connection identity.
4. The existing S3-compatible storage adapter is the right seam for R2; a second domain-level storage API would duplicate the provider boundary.
5. Cloudflare account inspection found no Hyperdrive config and no DeGame R2 bucket. Existing `aeelato`, `aeelato-preview`, `aeelato-r2-adapter`, and `aeelato-testing` resources belong to another product and must remain untouched.
6. The repository has a committed root `.env` path. Its contents were not opened or reproduced during this audit. Treat this as a repository security incident: rotate any credential that was ever committed, remove it from tracked history through the repository's approved secret-remediation procedure, and ensure future secret scanning blocks it. Do not echo its contents.

## 2. PostgreSQL + Hyperdrive adapter contract

The adapter must be DeGame-owned and expose a narrow `DataAccessPort`. It must not expose a raw vendor client to feature modules.

Required invariants:
- Browser Supabase Auth remains canonical. Browser sessions and refresh tokens are not reimplemented.
- Server requests validate Supabase-issued JWTs and pass verified claims to the database adapter.
- Each request uses a transaction-scoped identity: `BEGIN`; `SET LOCAL ROLE anon|authenticated`; transaction-local `request.jwt.claims`, `request.jwt.claim.sub`, and role settings; parameterized queries/RPCs; `COMMIT` or `ROLLBACK`.
- The adapter never uses `postgres`, `service_role`, a role with `BYPASSRLS`, or a shared mutable session identity.
- Hyperdrive owns upstream connection pooling. Worker isolates must not maintain an unbounded per-request pool. A connection is not released until its transaction is committed/rolled back.
- Prepared statements must follow the selected driver/Hyperdrive compatibility guidance; driver-specific toggles stay inside the adapter.
- Query contracts remain typed and DeGame-owned. Feature modules receive ports, not `pg`, Supabase SDK, or Hyperdrive bindings.
- Anonymous requests use `anon`; authenticated requests use `authenticated` only after JWT verification. No role escalation based on client-provided role strings.
- Existing Edge Functions continue to serve workflows not yet migrated; do not bulk-rewrite them in this slice.

The adapter source was not added in this commit because the repository's package/lockfile and TanStack/Nitro build pipeline must first be validated locally. Introducing an unverified PostgreSQL driver or a speculative Cloudflare entrypoint would risk breaking the canonical Node build and violate ADR-017's exact-commit verification requirement.

## 3. Review-only DB role SQL

See [DEG-HYPERDRIVE-ROLE-REVIEW-ONLY.sql](sql/DEG-HYPERDRIVE-ROLE-REVIEW-ONLY.sql).

Read-only role inspection against the canonical project confirmed:
- `postgres`: login, `BYPASSRLS` true (must not be used by app runtime).
- `service_role`: `BYPASSRLS` true (must not be used by Hyperdrive).
- `anon` and `authenticated`: NOLOGIN, no superuser, no BYPASSRLS.
- `de_game_hyperdrive`: does not exist.

No SQL was applied. The proposed role has no direct table grants; it may SET ROLE into existing `anon` or `authenticated` so existing grants and RLS policies remain authoritative. The password must be injected out-of-band when approved.

## 4. Cloudflare account and resource status

Read-only inspection of the named Mr Concept Com account:
- Account ID: `a58f82bfa63a446c060430770fd71a3a`.
- Hyperdrive configurations: none.
- R2 buckets: only `aeelato-testing`.
- Workers: AEELATO-owned scripts only; no DeGame Worker.
- No DeGame resources were created or changed.

A Worker dry-run cannot be truthfully reported until the app has a Workers-compatible entrypoint and complete binding IDs. A placeholder entrypoint that returns 503 or silently serves only the homepage is not an acceptable implementation of DeGame.

## 5. Verification status at audited HEAD

| Check | Status | Evidence / reason |
|---|---|---|
| Source / commit read-back | PASS (read-only audit) | HEAD and selected files read from GitHub at exact SHA. |
| Dependency/vendor inventory | PARTIAL | Architecture/runtime paths inspected; exhaustive direct-import/callsite scan still requires a local checkout/search. |
| Production DB role inspection | PASS (read-only) | Existing role flags queried; no role created or changed. |
| Production schema/data mutation | NOT RUN | Explicitly prohibited by the Phase 1 mandate. |
| TypeScript | NOT RUN | No local checkout/build runner available through connected GitHub API. |
| Node production build | NOT RUN | Same limitation; portable output remains configured in `vite.config.ts`. |
| Worker dry-run | BLOCKED | No Wrangler config, no DeGame Worker entrypoint, no Hyperdrive ID, no R2 binding. |
| R2 contract tests | NOT RUN | Existing adapter contract not locally executed. |
| Auth/RLS context tests | NOT RUN | Must be run against isolated PostgreSQL/Supabase using real JWT claim semantics. |
| Deployment / public LIVE | NO-GO | No production deployment; public LIVE remains disabled. |
| Payments / payouts | DISABLED | Paystack remains disabled; no Phase 2 activation. |

## 6. Phase 1 exit disposition

**Phase 1 is NOT COMPLETE.** The safe source audit and review-only SQL proposal are committed. The following must be completed before Phase 2:
1. Exhaustive repository-wide dependency scan and callsite map.
2. Local clean install + typecheck + portable Node build baseline.
3. Select and prove a Workers-compatible TanStack Start/Nitro output without regressing the Node artifact.
4. Implement and test the DataAccessPort/Hyperdrive adapter with transaction-local Auth/RLS context.
5. Wire ObjectStoragePort to R2 through the existing storage seam and add contract tests.
6. Define and test the MediaProviderPort contract and provider slots against the existing DeGame SFU contract.
7. Add Wrangler configuration with actual Hyperdrive/R2 IDs only after approved resource creation; no secrets committed.
8. Review and separately approve the DB role SQL before any production application.

**Safety:** no production DB mutation, role creation, provider activation, real payment/payout, Cloudflare resource creation, or deployment was performed. Public LIVE remains NO-GO.
