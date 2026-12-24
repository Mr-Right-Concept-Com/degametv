# DeGame Finalization Mandate — 2026-12-25

**Authority:** Founder-requested execution scope and closeout control.  
**Repository:** `Mr-Right-Concept-Com/degametv` · **Branch:** `main` only.  
**Canonical Supabase:** `dxijsbbdtwtbwdaajiyn` · **Identity:** Supabase Auth only.  
**Status:** ACTIVE — implementation and independent verification remain incomplete.  
**Source baseline observed before this mandate:** `ac373f8c5c510d676d388325d463d02d97c75a73`.  
**Control-only workflow change:** `42cacf542842b5c4735d8c239c2417456ebed8da`.

## 1. Closeout objective

Do not declare this chapter closed until every applicable item below has implementation evidence and the exact-commit verification required by ADR-017. A documented screen, source assertion, route returning HTTP 200, mocked provider, skipped test or green workflow alone is not completion.

## 2. Required product and engineering outcomes

1. Complete all 17-screen UI/UX acceptance: every screen's real interactions, loading/empty/error/denied/retry states, accessibility, responsive layouts and visual conformance at agreed desktop/tablet/mobile viewports.
2. Complete Elorae capability E2E against DeGame's canonical contracts: clips, notifications/preferences, follows, Pages/communities, chat, polls, reactions, reports, moderation, reconnection and role/tenant denial.
3. Reconcile and implement one creation workflow at `/studio/create` for content and live-event intent. Verify identity, metadata, draft persistence, media upload/quarantine/scan/transcode/READY, rights, release/access planning, publish authorization, idempotency, post-create management and live provisioning.
4. Complete creator destination OAuth/integrations, including PKCE/state, callback validation, user-scoped connection ownership, encrypted Vault token references, refresh, health, disconnect/revocation, least privilege and failure recovery. External OAuth must never replace DeGame/Supabase identity.
5. Complete outbound email and provider integrations through the existing provider fabric. Admins must be able to add, test, activate, disable and replace compatible providers through the Admin Vault/control plane without source edits or rebuilds. Credentials remain server-side; capability contracts, schemas, health, webhook verification, retries, suppression and delivery evidence are required.
6. Reconcile product controls, ADRs, architecture, provider contracts, implementation, database contracts, tests, navigation map and operational runbooks. Record conflicts explicitly; do not silently pick one source.
7. Complete security and production-readiness review: Auth/RBAC, RLS/policies/grants/FORCE RLS, SECURITY DEFINER functions, API exposure, secrets, webhook signatures, tenant isolation, abuse/rate limits, idempotency, audit logs, backup/restore, performance, accessibility, observability and incident/rollback procedures.
8. Deploy the fully verified exact `main` commit to Cloudflare only after all applicable gates pass and release NO-GO conditions are cleared.

## 3. Mandatory execution constraints

- Work directly on the established `main` repository. No branches, PRs, fresh clones, new sandboxes, duplicate environments or fragmented implementations.
- Preserve the existing persistent development checkout when it becomes available. Do not infer its path or replace it.
- GitHub API source edits are permitted for carefully scoped documentation/source changes, but are not a substitute for a working checkout, local execution, T1/T2/T4/T5 evidence or a real browser/runtime.
- One file per commit. Read back each changed file from `main` at its resulting commit/blob SHA before proceeding.
- Reuse the canonical Supabase project and existing domain contracts. No duplicate identity, creator, Page, media, ticket, wallet, ledger, notification or provider systems.
- No production DDL, migration application/repair/history mutation, destructive data change, production credential rotation, customer communication, payment activation, funds movement, provider activation or deployment without the separately required approval and evidence.
- Public LIVE remains NO-GO and Paystack remains disabled until their independent release controls are satisfied.
- No hardcoded provider names, model IDs, hostnames, credentials, project IDs, user IDs or environment-specific endpoints in product/domain logic.
- Keep provider integrations interchangeable behind typed capability adapters and runtime Admin Vault configuration. Provider changes must not require application rebuilds where the contract supports runtime configuration.

## 4. Independent verification protocol — T1 through T5 + PG

Use the repository's established ADR-017 layers; do not invent a reduced replacement.

- **T1 — source/repository:** establish exact repo, branch and HEAD; inspect baseline and diff; inspect imports, route wiring, types, contracts, security boundaries and secrets; read back every changed file at its exact commit.
- **T2 — static/release:** in the established executable environment, run locked install only when needed, lint, typecheck, focused unit/integration/contract tests, full relevant tests, production build, dependency/security/license checks, accessibility and architecture checks. Record commands, toolchain, exit codes and outputs.
- **T3 — database/schema:** inspect canonical target schema, migration ledger, grants, RLS/FORCE RLS, policies, constraints, indexes, triggers, functions, ownership and relevant data shape. Run safe behavioral/negative-path checks where authorized. Never mutate production as a shortcut.
- **T4 — functional:** execute actual API and authenticated browser journeys, including positive, invalid, denied, cross-tenant, pending, retry, duplicate/idempotency, expiry, disconnect/revocation and recovery cases.
- **T5 — runtime:** run the actual app/services in an authorized runtime; verify routes, APIs, database connectivity, provider behavior, logs and observable outcomes. If no executable runtime is available, mark BLOCKED/UNVERIFIED.
- **PG — direct PostgreSQL evidence:** record canonical project/environment, query intent, read-only inspection, safe behavioral probes, result counts/essential values and independent read-back. Separate local disposable DB evidence from production evidence.

A slice is VERIFIED only when all applicable layers pass. Otherwise retain PARTIALLY IMPLEMENTED, BLOCKED, UNVERIFIED or NOT TESTED with exact missing evidence. No test may be silently skipped or reported as pass.

## 5. GitHub Actions budget and certification rule

- Do not dispatch GitHub Actions for routine implementation, source edits, intermediate checks or exploratory debugging.
- The `degame-source-verification.yml` workflow is manual-dispatch only. Run it only at the final production-certification checkpoint, against the exact release candidate, after local T1–T5/PG work is ready for certification.
- GitHub Actions is supplementary certification telemetry, not a replacement for independent ADR-017 evidence. A green run cannot override failed or missing T1–T5/PG evidence.
- Do not add push-triggered, broad matrix or recurring workflows that consume minutes unexpectedly. Any proposed new workflow requires a documented cost and trigger review first.

## 6. Ordered execution sequence

A. Re-establish and inspect the existing development checkout; do not create a replacement environment.  
B. Reconcile current `main`, control docs, exact source inventory, 17-screen test matrix, Elorae reconciliation and canonical Supabase schema/migration history.  
C. Complete the 17-screen UI interaction/responsive/visual coverage and fix findings in connected vertical slices.  
D. Complete the unified authenticated content/live creation lifecycle through draft, media READY, rights, publication and live provisioning.  
E. Complete Elorae clips, notifications, follows, community, chat/polls/reactions and moderation end to end.  
F. Complete creator OAuth, relay/destination integrations, outbound email and provider-neutral Admin Vault workflows.  
G. Complete security, database, operational, accessibility, performance and production-readiness review.  
H. Run the manual GitHub Actions certification workflow once against the exact candidate; reconcile any failures.  
I. Deploy that same verified `main` commit to Cloudflare, then verify HTTPS, domain routing, frontend, auth, database and critical user journeys. No deployment before GO.

## 7. Current evidence and honest blockers

At the time this mandate was written, GitHub API access and the canonical Supabase connection were available; the Vercel sandbox had hit its usage cap. GitHub API read/write access and Supabase SQL inspection do not execute the app, local tests, browser E2E or provider callbacks.

Recent read-only Supabase snapshot: 124 public base tables; RLS enabled on all 124; FORCE RLS on 18; 180 public policies; 336 migration records. These are inventory counts, not a security pass. Reconcile all relevant objects and migration files before any migration or production write.

The 17-screen Playwright matrix and unified creation journey exist in source, but the inspected test currently includes route smoke and a credential-gated basic creation-tab test. It does not yet prove every screen's interactions, responsive visuals, full publication lifecycle or all Elorae journeys. No claim of completion is authorized.

Creator OAuth, actual clips, real destination relay, real outbound delivery/provider activation, authenticated Elorae parity, full security review, local execution, runtime evidence and Cloudflare release remain open unless new exact evidence is added.

## 8. Chapter closure checklist

Close only when:
- [ ] 17 screens pass interaction, accessibility, responsive and visual acceptance.
- [ ] Elorae journeys pass with authenticated roles and real dependencies.
- [ ] Unified content/live creation passes draft → media READY → rights → publish → manage.
- [ ] Creator OAuth and destination integrations pass callback, refresh, health and revocation.
- [ ] Outbound email and provider fabric pass real delivery/failure/retry tests.
- [ ] Admin Vault can swap providers at runtime without code rebuilds.
- [ ] Architecture, controls, source, DB contracts and navigation map reconcile.
- [ ] Security and operational readiness have no unresolved P0/P1 blockers.
- [ ] T1–T5 + PG evidence is complete for the exact release commit.
- [ ] Manual certification workflow is run once and reviewed.
- [ ] Same verified `main` commit is deployed to Cloudflare and production smoke/E2E evidence passes.
- [ ] Payments and Public LIVE remain correctly gated unless separately approved and certified.

**Until every applicable box is evidenced, status remains ACTIVE / NOT PRODUCTION-CERTIFIED.**
