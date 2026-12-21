# Obi 22 implementation tracker

Repository: `Mr-Right-Concept-Com/degametv`
Target: `main` only. No branches or pull requests.

## Rules
- Read this file at the start of every run. Take the next TODO slice in sequence, implement, test, commit to main, update this tracker, then continue.
- Each journey has five workstreams: endpoints, migrations/RLS/grants (or verified not required), frontend, failure/security handling, and written E2E spec plus real execution.
- Status values: `TODO`; `DONE (<full commit SHA>; <passing test command/output>)`; `BLOCKED: needs operator (<specific dependency>)`.
- Never mark DONE without passing real test output. A spec alone is not completion.
- No mocks, fake credentials, simulated provider responses as live proof, or seeded production data.
- All schema changes use `supabase/migrations/`; RLS enabled, least-privilege grants, and anon/authenticated/service_role verification.
- Prefer local/sandbox tests. Use CI only when local execution is demonstrably impossible and document why.
- Provider/device acceptance may be BLOCKED only after code and the provider-bound E2E suite are ready. Do not block code work that can proceed without credentials.
- Fix failing tests in the same run. Commit coherent slices directly to main.

## Journey checklists

### J1 — Discover DeGame

Scope: Discovery/catalogue endpoints, taxonomy/indexes if required, discovery UI, empty/error/rate-limit handling, Playwright filters and pagination.

| Workstream | Status | Evidence |
|---|---|---|
| Endpoints / service contracts | TODO | — |
| Migrations / RLS / grants | TODO | — |
| Frontend integration | TODO | — |
| Failure handling / security | TODO | — |
| E2E spec + real test output | TODO | — |

### J2 — Profile, verification and preferences

Scope: Profile/preferences endpoints and persistence, settings/verification UI, validation/privacy/stale-session handling, Playwright persistence and authorization.

| Workstream | Status | Evidence |
|---|---|---|
| Endpoints / service contracts | TODO | — |
| Migrations / RLS / grants | TODO | — |
| Frontend integration | TODO | — |
| Failure handling / security | TODO | RPC requires service_role; authenticated/anon EXECUTE revoked; idempotency keys, balance locking, append-only credit/reversal, insufficient-balance rejection. |
| E2E spec + real test output | TODO | Unauthenticated fulfill/reverse E2E cases added `f87e16c`; live DB authorization/missing-reward checks succeeded; full Playwright not run. |

### J3 — Follow creators, Pages and watch

Scope: Follow/unfollow, Page and watch endpoints, constraints/indexes if needed, follow/watch UI, duplicate/private/deleted/expired-entitlement handling, Playwright access tests.

| Workstream | Status | Evidence |
|---|---|---|
| Endpoints / service contracts | TODO | — |
| Migrations / RLS / grants | TODO | — |
| Frontend integration | TODO | — |
| Failure handling / security | TODO | — |
| E2E spec + real test output | TODO | — |

### J4 — Community/chat/moderation/polls

Scope: Realtime chat, moderation and poll endpoints/contracts, durable schema only if missing, room/moderator/poll UI, reconnect/duplicate-vote/blocked-user failures, realtime E2E.

| Workstream | Status | Evidence |
|---|---|---|
| Endpoints / service contracts | TODO | — |
| Migrations / RLS / grants | TODO | — |
| Frontend integration | TODO | — |
| Failure handling / security | TODO | — |
| E2E spec + real test output | TODO | — |

### J5 — Purchase or claim event pass

Scope: Checkout/claim/verify via provider fabric, entitlement constraints if missing, pass UI, decline/replay/idempotency/expiry/compensation, provider sandbox E2E.

| Workstream | Status | Evidence |
|---|---|---|
| Endpoints / service contracts | TODO | — |
| Migrations / RLS / grants | TODO | — |
| Frontend integration | TODO | — |
| Failure handling / security | TODO | — |
| E2E spec + real test output | TODO | — |

### J6 — Ticketed live events and replays

Scope: Ticket/seat/payment/playback endpoints, reservation/entitlement constraints, ticket/replay UI, seat contention/payment failure/refund/expiry, Playwright E2E.

| Workstream | Status | Evidence |
|---|---|---|
| Endpoints / service contracts | TODO | — |
| Migrations / RLS / grants | TODO | — |
| Frontend integration | TODO | — |
| Failure handling / security | TODO | — |
| E2E spec + real test output | TODO | — |

### J7 — Gifts and tips

Scope: Gift/tip intent, settlement/refund via provider fabric and canonical wallet ledger, gifting UI, insufficient balance/decline/replay/refund, sandbox E2E.

| Workstream | Status | Evidence |
|---|---|---|
| Endpoints / service contracts | TODO | — |
| Migrations / RLS / grants | TODO | — |
| Frontend integration | TODO | — |
| Failure handling / security | TODO | — |
| E2E spec + real test output | TODO | — |

### J8 — Memberships/subscriptions

Scope: Subscription checkout/webhook/renew/cancel/refund, canonical entitlement constraints, membership UI, failed renewal/replay/cancel/expired access, sandbox E2E.

| Workstream | Status | Evidence |
|---|---|---|
| Endpoints / service contracts | TODO | — |
| Migrations / RLS / grants | TODO | — |
| Frontend integration | TODO | — |
| Failure handling / security | TODO | — |
| E2E spec + real test output | TODO | — |

### J9 — Creator application

Scope: Application/eligibility/review/appeal endpoints, audit schema if absent, applicant/reviewer UI, duplicate/missing evidence/unauthorized reviewer/rejection, Playwright E2E.

| Workstream | Status | Evidence |
|---|---|---|
| Endpoints / service contracts | TODO | — |
| Migrations / RLS / grants | TODO | — |
| Frontend integration | TODO | — |
| Failure handling / security | TODO | — |
| E2E spec + real test output | TODO | — |

### J10 — Authorized Studio access

Scope: Studio authorization/context endpoints, permission constraints if needed, role-aware UI, revoked membership/expired invite/escalation/session changes, role-matrix E2E.

| Workstream | Status | Evidence |
|---|---|---|
| Endpoints / service contracts | TODO | — |
| Migrations / RLS / grants | TODO | — |
| Frontend integration | TODO | — |
| Failure handling / security | TODO | — |
| E2E spec + real test output | TODO | — |

### J11 — Short-form and VOD publishing

Scope: Upload/processing/transcode/publish via provider registry, asset/job lifecycle if absent, editor/publish UI, interrupted upload/scan/transcode/rights/retry, provider E2E.

| Workstream | Status | Evidence |
|---|---|---|
| Endpoints / service contracts | TODO | — |
| Migrations / RLS / grants | TODO | — |
| Frontend integration | TODO | — |
| Failure handling / security | TODO | — |
| E2E spec + real test output | TODO | — |

### J12 — Vertical/mobile IRL live streaming

Scope: Live provision/start/stop/heartbeat/recovery via provider registry, session schema if missing, mobile broadcast UI, drop/reconnect/duplicate start/outage/rights, device/provider E2E.

| Workstream | Status | Evidence |
|---|---|---|
| Endpoints / service contracts | TODO | — |
| Migrations / RLS / grants | TODO | — |
| Frontend integration | TODO | — |
| Failure handling / security | TODO | — |
| E2E spec + real test output | TODO | — |

### J13 — Paid VOD

Scope: VOD checkout/entitlement/playback via payment/media fabrics, entitlement constraints, paywall/player UI, decline/replay/expired pass/signed URL expiry/outage, provider E2E.

| Workstream | Status | Evidence |
|---|---|---|
| Endpoints / service contracts | TODO | — |
| Migrations / RLS / grants | TODO | — |
| Frontend integration | TODO | — |
| Failure handling / security | TODO | — |
| E2E spec + real test output | TODO | — |

### J14 — Recurring shows and faith programming

Scope: Schedule/series/occurrence/reminder endpoints, recurrence persistence if absent, calendar UI, timezone/DST/duplicate reminder/cancellation/delivery failures, Playwright E2E.

| Workstream | Status | Evidence |
|---|---|---|
| Endpoints / service contracts | TODO | — |
| Migrations / RLS / grants | TODO | — |
| Frontend integration | TODO | — |
| Failure handling / security | TODO | — |
| E2E spec + real test output | TODO | — |

### J15 — Challenges and competitions

Scope: Premiere/schedule/ticket/playback endpoints, premiere state if missing, premiere UI, sold-out race/late payment/replay/stream failure, provider E2E.

| Workstream | Status | Evidence |
|---|---|---|
| Endpoints / service contracts | TODO | — |
| Migrations / RLS / grants | TODO | — |
| Frontend integration | TODO | — |
| Failure handling / security | TODO | — |
| E2E spec + real test output | TODO | — |

### J16 — Artist and performance events

Scope: Create/publish/close/enter/submit/judge/score/rank/results/reward/dispute/appeal/audit; schema/RLS/grants; organizer/entrant/judge/viewer UI; state/role/duplicate/limit/reward failures; happy-path and security E2E.

| Workstream | Status | Evidence |
|---|---|---|
| Endpoints / service contracts | TODO | Lifecycle handler `8e8c5b4`; close/judging transitions `4352628`; wallet fulfill/reverse actions `2c651ab` (runtime E2E pending). |
| Migrations / RLS / grants | TODO | Challenge schema migrations `20261221004916`, `20261221004938`; wallet reward ledger migrations `20261221005010`, `20261221005011` applied to project. RPCs service_role-only. |
| Frontend integration | TODO | Reward API actions wired; role-specific reward UI remains in slice 04. |
| Failure handling / security | TODO | Caller-JWT Page role `147922e`; RPC service_role guard; idempotency keys, locked balance, append-only credit/reversal, insufficient-balance rejection. |
| E2E spec + real test output | TODO | Security spec `7389fdd`/`0552320`; wallet unauthenticated cases `f87e16c`; authenticated full lifecycle suite added in `34275fc` (organizer/entrant/judge, invalid state, duplicate entry, entry limit, self-score denial, ranking, reward fulfillment/reversal retries). Runtime Playwright not run. |

### J17 — Pages, teams and organisations

Scope: Artist/event/rights/live/VOD/playback endpoints via provider registry, event/rights schema if missing, performance UI, rights rejection/drop/cancel/expiry, provider E2E.

| Workstream | Status | Evidence |
|---|---|---|
| Endpoints / service contracts | TODO | — |
| Migrations / RLS / grants | TODO | — |
| Frontend integration | TODO | — |
| Failure handling / security | TODO | — |
| E2E spec + real test output | TODO | — |

### J18 — Analytics

Scope: Page ownership/member/role/invite/verification/storefront/collaboration endpoints; constraints/RLS; org UI; expired invite/owner transfer/revoked member/escalation; role/lifecycle E2E.

| Workstream | Status | Evidence |
|---|---|---|
| Endpoints / service contracts | TODO | — |
| Migrations / RLS / grants | TODO | — |
| Frontend integration | TODO | — |
| Failure handling / security | TODO | — |
| E2E spec + real test output | TODO | — |

### J19 — Financial closeout and payouts

Scope: Canonical event ingestion/aggregation/read endpoints, aggregates/indexes if needed, analytics UI, duplicate/out-of-order/timezone/scope/staleness, correctness/access E2E.

| Workstream | Status | Evidence |
|---|---|---|
| Endpoints / service contracts | TODO | — |
| Migrations / RLS / grants | TODO | — |
| Frontend integration | TODO | — |
| Failure handling / security | TODO | — |
| E2E spec + real test output | TODO | — |

### J20 — Creator organisation operations

Scope: Reconciliation/settlement/refund/payout request-approval-audit via provider fabric and ledger, idempotency/audit if missing, finance UI, replay/mismatch/insufficient balance/separation-of-duties/provider failure, sandbox E2E.

| Workstream | Status | Evidence |
|---|---|---|
| Endpoints / service contracts | TODO | — |
| Migrations / RLS / grants | TODO | — |
| Frontend integration | TODO | — |
| Failure handling / security | TODO | — |
| E2E spec + real test output | TODO | — |

### J21 — Web/PWA/Expo continuity

Scope: Org operations/team invite/role/collaboration endpoints, audit/role constraints if missing, workspace UI, revoked access/expired invite/concurrent edit/unauthorized finance, Playwright E2E.

| Workstream | Status | Evidence |
|---|---|---|
| Endpoints / service contracts | TODO | — |
| Migrations / RLS / grants | TODO | — |
| Frontend integration | TODO | — |
| Failure handling / security | TODO | — |
| E2E spec + real test output | TODO | — |

### J22 — undefined

Scope: Shared auth/pass/playback/creator APIs and native OTA lifecycle, metadata only if needed, web/PWA/Expo UI, offline/network drop/expired session/pass/interrupted update/rollback, web and device E2E.

| Workstream | Status | Evidence |
|---|---|---|
| Endpoints / service contracts | TODO | — |
| Migrations / RLS / grants | TODO | — |
| Frontend integration | TODO | — |
| Failure handling / security | TODO | — |
| E2E spec + real test output | TODO | — |

## Execution slices — strict order

Each slice should normally be one coherent commit. Split further only when needed to keep commits reviewable; update this tracker first.

| # | Slice | Journeys | Commit boundary | Status | Commit / test evidence |
| 01 | J16 lifecycle contract, authorization and state machine | J16 | Server actions, strict validation, organizer/entrant/judge guards, state transitions, audit. | TODO | Existing handler `8e8c5b4`; registration `28eafee`; role correction `147922e`; added close/judging transitions `4352628`. No runtime tests available in this environment. |
| 02 | J16 scoring, ranking, results, disputes and appeals | J16 | Transactional scoring/ranking/results and dispute resolution/appeal workflow. | TODO | Added atomic `publish_challenge_results` SECURITY DEFINER RPC; advisory lock, deterministic aggregate ranking, unresolved-dispute publication gate, transactional entry/challenge status updates and idempotent retry. Handler now delegates publication to RPC. Authenticated E2E spec now covers dispute gate/resolution and publication retry. Commits `0b78cef`, `d4d8a1d`, `2d6ad0d`, `fdf87c1`, `a371dc2`. Live DB function/grant checks PASS; runtime E2E not executable here. Scoring/rubric/dispute appeal UI and runtime acceptance remain outstanding. |
| 03 | J16 rewards through canonical wallet ledger | J16 | Idempotent wallet reward fulfillment and compensation; no parallel ledger. | TODO | Partial implementation committed: `ba0e330`, `2c651ab`, `8038cb3`, `f87e16c`, `86c14e8`; follow-up hardening `35e5d97`. Supabase migrations applied. Live Supabase SQL verification: 9/9 checks PASS (RPCs installed; SECURITY DEFINER; service_role EXECUTE; anon/authenticated denied; locked account/append-only ledger logic; reversal balance guard; ledger entry/status constraints). Playwright/Deno runtime E2E not run; keep TODO. |
| 04 | J16 creator/participant/judge/viewer frontend | J16 | Role-specific UI, loading/empty/error/retry states. | TODO | Creator Studio now includes authenticated challenge creation, organizer-owned listing, publish/close/start-judging actions, and loading/empty/error/retry states via the existing lifecycle function. Commits `9937400`, `2a73e5b`, `fd59fa8`, `113ca33`. Participant/judge/viewer submission, scoring, results, dispute and reward experiences still outstanding; runtime/browser verification not executable here. |
| 05 | J16 full E2E suite and local execution | J16 | Happy path, unauthorized, invalid state, duplicate, entry limit and reward failure; run and fix. | TODO | Authenticated lifecycle suite `34275fc`; existing unauthenticated/security suite retained. Execution attempted: Node v22.16.0/npm 10.9.2 available, but no repository checkout/package dependencies, Deno or Supabase CLI; global `playwright test` invocation failed (`unknown command 'test'`). Requires isolated staging credentials for organizer, entrant, second entrant, judge, judge user ID, and funded test wallet; no production fixtures. |
| 06 | Payment webhook signatures, replay and idempotency | J5-J8,J13,J20 | Provider-neutral event verification, deduplication and replay safety. | TODO | Webhook receipt ledger + service_role-only claim/complete/fail RPCs in `20261221110000_payment_webhook_event_idempotency.sql`; `payment-webhook` claims verified success deliveries by provider + raw-body SHA-256 and records completion/failure. Stripe stale timestamp/raw-body replay tests added `14a2fbc`. Live DB privilege/RLS assertions PASS 12/12. Deno runtime tests and deployed webhook replay E2E not run; remains TODO. |
| 07 | Payment reconciliation and settlement jobs | J5-J8,J20 | Durable reconciliation, retry, mismatch and dead-letter behavior. | TODO | Added provider-neutral durable reconciliation queue with RLS, service_role-only enqueue/claim/complete/fail RPCs, SKIP LOCKED leases, bounded exponential retry, mismatch and dead-letter states, lease-expiry recovery, provider-registry-backed worker, webhook mismatch enqueue, and real-provider Playwright E2E spec. Migrations `20261221121000`, `20261221121500`, and `20261221122000` applied. Commits `b3e2189`, `3cb893c`, `c4a0044`, `5725c6f`, `9aed67e`, `43a1e56`, `62ac001`, `09d4c5c`, `a371dc2`, `83245c8`, `823f208`. DB RLS/grant/SECURITY DEFINER checks PASS; no real provider transaction configured and runtime E2E not executable here. Settlement-to-canonical-order ledger reconciliation and scheduled worker trigger remain outstanding. |
| 08 | Refund, payout request/approval and audit | J7,J8,J20 | Canonical ledger/provider flows and separation of duties. | TODO | — |
| 09 | Pass, seat, wallet and subscription E2E | J5-J8,J13,J20 | Frontend wiring, failure recovery and sandbox-ready suites. | TODO | — |
| 10 | Media upload, scanning, processing and publish | J11,J13,J17 | Provider-registry lifecycle, retries and rights enforcement. | TODO | — |
| 11 | Live provision, reconnect, stream recovery and replay | J12,J15,J17 | Provider-neutral session state and webhook lifecycle. | TODO | — |
| 12 | Signed playback, DRM/CDN adapter and paid access | J6,J11,J13,J15,J17 | Entitlement checks, signed access, expiry and replay. | TODO | — |
| 13 | Media creator UI and E2E suites | J11-J13,J15,J17 | Upload, publish, broadcast, premiere and playback UI/tests. | TODO | — |
| 14 | Pages ownership, roles, invitations and membership | J3,J18,J21 | Server lifecycle and least-privilege authorization. | TODO | — |
| 15 | Page verification, storefront and collaboration | J3,J18,J21 | Verification, legal seller identity, storefront and collaboration UI. | TODO | — |
| 16 | Pages/org lifecycle E2E | J3,J18,J21 | Role matrix, revoked membership, expired invitation and ownership tests. | TODO | — |
| 17 | Discovery, profiles, preferences and follows | J1-J3 | Catalogue/search, profile persistence, preferences, follow/watch. | TODO | — |
| 18 | Community, chat, moderation and polls | J4 | Server moderation/poll contracts, realtime reconnect and permissions. | TODO | — |
| 19 | Creator application and Studio authorization | J9-J10 | Review/appeal lifecycle and complete Studio permission matrix. | TODO | — |
| 20 | Recurring schedules, reminders and programming | J14 | Recurrence/timezone/reminder lifecycle and failure handling. | TODO | — |
| 21 | Analytics ingestion, aggregation and scoped access | J19 | Accurate events, aggregation and authorization. | TODO | — |
| 22 | Artist/performance event integration | J17 | Rights-aware artist/performance workflows across media and ticketing. | TODO | — |
| 23 | Web/PWA/Expo shared contracts and parity | J22 | Auth, passes, playback and creator tools parity. | TODO | — |
| 24 | Expo OTA lifecycle and native E2E | J22 | Signed update channels, rollout/rollback and device acceptance. | TODO | — |
| 25 | verify:all orchestration and final acceptance | J1-J22 | Single command runs all suites and prints pass/fail/operator-blocked table. | TODO | Runner `adfb533`; package command `5b050d0`; manual workflow `32108ae`. Awaiting operator-triggered workflow run. |

## Operator-dependent acceptance

External dependencies never justify stubs. Mark these blocked only after the code and corresponding suite are complete.

| Dependency | Required Vault/environment configuration | Validation | Status |
|---|---|---|---|
| GitHub Actions Edge Function deployment | Add repository Actions secret `SUPABASE_ACCESS_TOKEN` and `SUPABASE_PROJECT_REF` (project reference) | Push a change under `supabase/functions/` on `main`; confirm `Deploy changed Edge Functions` deploys only affected functions. Missing either secret causes a warning and safe skip. | BLOCKED: needs operator |
| Payment processor sandbox | Existing provider registry/Vault API credential, webhook signing secret and configured webhook URL | Run sandbox checkout; verify signed delivery, settlement, replay rejection, refund and reconciliation against provider dashboard and ledger | BLOCKED: needs operator |
| Media storage/transcoding | Existing media provider credentials, upload/signing secret, callback secret and webhook URL | Upload a real test asset; verify scan/transcode/publish callbacks and object metadata | BLOCKED: needs operator |
| Live streaming | Existing live provider credentials, ingest/playback configuration, webhook signing secret and URL | Start real stream, force reconnect, end stream and verify replay/playback | BLOCKED: needs operator |
| Email | Existing email provider Vault credentials and verified sender/domain | Trigger staging reminder and inspect provider delivery event | BLOCKED: needs operator |
| Push | Existing push provider credentials and registered test device token | Register test device and verify real push delivery/receipt | BLOCKED: needs operator |
| Expo/native devices | Expo/EAS credentials and physical iOS/Android devices | Install build, authenticate, test pass/playback/creator flows, deploy OTA and verify rollback | BLOCKED: needs operator |

## Existing artifacts — not automatically DONE

J16 task mapping (statuses remain TODO until runtime tests pass):
- Endpoint/state-machine baseline: `8e8c5b406e6e26bd2fa519a6a01853bff1b2653d`.
- Supabase function registration/config: `28eafee7fdb0599501740cc3c416689e0fa6a695`.
- Page-role authorization uses the caller JWT context: `147922ebffc6b37b0e46741fc691a893c2b0209f`.
- Security E2E specification: `7389fdd92af38257b9e0bb135ccbe825b55a70be`; assertion correction: `05523207ac24cc3e2eaff5028e3fb49ddefaaacc`.
- Additional close and start-judging state transitions: `4352628ef6370aa08c4856911b122b5a1257f937`.
- Known runtime verification remains outstanding; no J16 workstream is marked DONE.
The following commits/files exist on main but are not accepted as complete until their full checklist and runtime test output pass:
- Challenge lifecycle endpoint: `8e8c5b406e6e26bd2fa519a6a01853bff1b2653d`.
- Supabase function registration: `28eafee7fdb0599501740cc3c416689e0fa6a695`.
- Page-role JWT-context correction: `147922ebffc6b37b0e46741fc691a893c2b0209f`.
- Challenge security spec: `7389fdd92af38257b9e0bb135ccbe825b55a70be`; assertion fix: `05523207ac24cc3e2eaff5028e3fb49ddefaaacc`.
- Challenge schema files: `supabase/migrations/20261221004916_challenge_lifecycle.sql` and `supabase/migrations/20261221004938_harden_challenge_client_grants.sql`.
- No passing runtime output has been recorded for these artifacts; J16 therefore remains TODO.

## Run ledger

| Date | Slice | Commit | Test command | Real output | Tracker update commit |
|---|---|---|---|---|---|
| 2026-12-21 | Tracker initialization | `e0547f11a815fec393a201c6b363b1c8f146b722` | Not run (documentation-only) | Not run — no application code changed. | `e0547f11a815fec393a201c6b363b1c8f146b722` |
| 2026-12-21 | J16 lifecycle + verify:all bootstrap | `4352628`, `adfb533`, `32108ae`, `5b050d0` | Not run — unavailable locally | Cannot run: no repository checkout; Deno, Supabase CLI, Docker and Vitest are absent; npm/Node exist but dependencies are not installed. `verify:all` now triggers on every push to `main` as well as manual dispatch (`4c712bd`). Edge Function deploy workflow added (`f3c0312`); requires `SUPABASE_ACCESS_TOKEN` and `SUPABASE_PROJECT_REF` repository secrets. | Push-triggered run pending. |
| 2026-12-21 | Slice 03 — canonical wallet rewards | `ba0e330`, `2c651ab`, `8038cb3`, `f87e16c`, `86c14e8`, `35e5d97` | Live Supabase SQL authorization/integrity checks | PASS 9/9 read-only SQL assertions: both RPCs installed and SECURITY DEFINER; service_role EXECUTE=true; authenticated/anon EXECUTE=false; account locking, immutable ledger credit/reversal, reversal balance guard, ledger entry types and reversed status verified. Deno/Vitest/Playwright unavailable locally; runtime E2E remains TODO. | `ddae228` (evidence mapping); this correction follows. |
| 2026-12-21 | Slice 05 — J16 full E2E suite | `34275fc` | `playwright test tests/e2e/challenge-lifecycle.authenticated.spec.ts` | NOT RUN: no repository checkout or npm dependencies; Deno/Supabase CLI unavailable. Global Playwright executable is not the Node Playwright test runner (`unknown command 'test'`). Suite requires isolated staging user tokens and a funded test wallet; no live test identities/credentials supplied. | `cd76704` |
| 2026-12-21 | Slice 06 — payment webhook replay/idempotency | `4e1929d`, `0522afc`, `144cdb6`, `14a2fbc` | Live Supabase metadata/RLS/grant assertions | PASS 12/12: receipt table installed with RLS; anon/authenticated table reads and claim execution denied; service_role read/claim/complete/fail allowed; all three RPCs SECURITY DEFINER. Deno adapter tests and end-to-end provider webhook replay were NOT RUN; no repo checkout/dependencies or enabled provider sandbox credentials. | `0275a0a` |\n| 2026-12-21 | Slice 02 — atomic scoring results and dispute gate | `0b78cef`, `d4d8a1d`, `2d6ad0d`, `fdf87c1`, `a371dc2` | Live Supabase function privilege verification; authenticated Playwright E2E spec added | PASS: RPC exists, SECURITY DEFINER=true, anon/authenticated EXECUTE=false, service_role EXECUTE=true. NOT EXECUTABLE: no repository checkout/dependencies/Deno/Playwright in this session. | This tracker update |
| 2026-12-21 | Slice 04 — Creator Studio challenge workspace | `9937400`, `2a73e5b`, `fd59fa8`, `113ca33` | UI implementation; challenge list/create/transition function contract | NOT EXECUTABLE: browser build/typecheck/Playwright unavailable in this session. | This tracker update |
| 2026-12-21 | Slice 07 — payment reconciliation queue and worker | `b3e2189`, `3cb893c`, `c4a0044`, `5725c6f`, `9aed67e`, `43a1e56`, `62ac001`, `09d4c5c`, `a371dc2`, `83245c8`, `823f208` | Live Supabase RLS/grant/SECURITY DEFINER checks; real-provider Playwright E2E spec added | PASS: queue RLS=true; anon/authenticated SELECT=false; service_role SELECT=true. PASS: all five RPCs SECURITY DEFINER=true, anon/authenticated EXECUTE=false, service_role EXECUTE=true. NOT EXECUTABLE: real-provider worker E2E requires configured provider transaction; local Deno/Playwright unavailable. | This tracker update |
