# Obi 22 implementation tracker

Repository: `Mr-Right-Concept-Com/degametv`
Target: `main` only. No branches or pull requests.

## Rules
- Read this file at the start of every run. Take the next TODO slice in sequence, implement, test, commit to main, update this tracker, then continue.
- Each journey has five workstreams: endpoints, migrations/RLS/grants (or verified not required), frontend, failure/security handling, and written E2E spec plus real execution.
- Status values: `TODO`; `BUILT (unverified; <commit hashes>)`; `BLOCKED: needs operator (<specific dependency>)`; `DONE` is reserved for Phase 2 runtime acceptance.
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

### J22 — Cross-device continuity and recovery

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
| 03 | J16 rewards through canonical wallet ledger | J16 | Idempotent reward fulfillment/compensation across wallet, loyalty points and manual delivery. | BUILT (unverified) | Added operational reversal for fulfilled physical/digital rewards with required disposition, return/cancellation/access-revocation reference, organizer/Page-role verification and immutable audit event; wired ChallengeRewardPanel and authenticated lifecycle E2E for digital revocation, physical return and idempotent retry. Commits `4bb7a74`, `733e61e`, `8098590`, `fa11035`, `a45d5b3`, `7b992f6`, `9b51a87`. Live Supabase RPC security/evidence checks PASS; runtime E2E not executable. Remains TODO pending verify:all/runtime acceptance. Fixes: `9b51a87` corrects the actor-role helper signature introduced in `7b992f6` (which hardened `4bb7a74`). |
| 04 | J16 creator/participant/judge/viewer frontend | J16 | Role-specific UI, loading/empty/error/retry states. | TODO | Creator Studio now includes authenticated challenge creation, organizer-owned listing, publish/close/start-judging actions, and loading/empty/error/retry states via the existing lifecycle function. Commits `9937400`, `2a73e5b`, `fd59fa8`, `113ca33`. Participant/judge/viewer submission, scoring, results, dispute and reward experiences still outstanding; runtime/browser verification not executable here. |
| 05 | J16 full E2E suite and local execution | J16 | Happy path, unauthorized, invalid state, duplicate, entry limit and reward failure; run and fix. | TODO | Authenticated lifecycle suite `34275fc`; existing unauthenticated/security suite retained. Execution attempted: Node v22.16.0/npm 10.9.2 available, but no repository checkout/package dependencies, Deno or Supabase CLI; global `playwright test` invocation failed (`unknown command 'test'`). Requires isolated staging credentials for organizer, entrant, second entrant, judge, judge user ID, and funded test wallet; no production fixtures. |
| 06 | Payment webhook signatures, replay and idempotency | J5-J8,J13,J20 | Provider-neutral event verification, deduplication and replay safety. | TODO | Webhook receipt ledger + service_role-only claim/complete/fail RPCs in `20261221110000_payment_webhook_event_idempotency.sql`; `payment-webhook` claims verified success deliveries by provider + raw-body SHA-256 and records completion/failure. Stripe stale timestamp/raw-body replay tests added `14a2fbc`. Live DB privilege/RLS assertions PASS 12/12. Deno runtime tests and deployed webhook replay E2E not run; remains TODO. |
| 07 | Payment reconciliation and settlement jobs | J5-J8,J20 | Durable reconciliation, retry, mismatch and dead-letter behavior. | TODO | Added provider-neutral durable reconciliation queue with RLS, service_role-only enqueue/claim/complete/fail RPCs, SKIP LOCKED leases, bounded exponential retry, mismatch and dead-letter states, lease-expiry recovery, provider-registry-backed worker, webhook mismatch enqueue, and real-provider Playwright E2E spec. Migrations `20261221121000`, `20261221121500`, and `20261221122000` applied. Commits `b3e2189`, `3cb893c`, `c4a0044`, `5725c6f`, `9aed67e`, `43a1e56`, `62ac001`, `09d4c5c`, `a371dc2`, `83245c8`, `823f208`. DB RLS/grant/SECURITY DEFINER checks PASS; no real provider transaction configured and runtime E2E not executable here. Settlement-to-canonical-order ledger reconciliation and scheduled worker trigger remain outstanding. |
| 08 | Refund, payout request/approval and audit | J7,J8,J20 | Refund settlement, payout request/approval/processing, audit and separation of duties. | TODO | Fixed malformed action-schema separator in `manage-withdrawal-request`; exposed audited payout completion/failure RPCs through the Edge Function, integrated processor confirmation/failure controls into the protected admin payout route, and extended E2E for paid/failed states. Commits `4992203`, `bbde008`, `8d954bf`, `a13ed8e`, `39056f6`, `4a97e8b`, `aa2210e`. Existing refund adapter remains provider-neutral. Provider transfer initiation remains an operator-confirmed external transfer (provider key/reference recorded); no configured provider payout-transfer capability or live payout sandbox. Runtime E2E not executable. Fix: `4992203` fixes malformed schema text in earlier `e9a9aa5`; `cec496f` is the prior correction to the same-actor authorization expectation. |
| 09 | Pass, seat, wallet and subscription E2E | J5-J8,J13,J20 | Paid pass/seat reservation, wallet visibility, subscription cancellation and provider checkout recovery. | BUILT (unverified) | Extended authenticated staging E2E to assert cancellation retry is idempotent and preserves the original period-end timestamp. Commit `d7e61db`. Existing seat duplicate-denial and wallet visibility assertions retained. Live DB cancellation RPC grants PASS; runtime E2E not executable and provider checkout/renewal/refund acceptance remains pending. |
| 10 | Media upload, scanning, processing and publish | J11,J13,J17 | Provider-registry lifecycle, retries and rights enforcement. | TODO | — |
| 11 | Live provision, reconnect, stream recovery and replay | J12,J15,J17 | Provider-neutral session state and webhook lifecycle. | TODO | — |
| 12 | Signed playback, DRM/CDN adapter and paid access | J6,J11,J13,J15,J17 | Entitlement checks, signed access, expiry and replay. | TODO | — |
| 13 | Media creator UI and E2E suites | J11-J13,J15,J17 | Upload, publish, broadcast, premiere and playback UI/tests. | TODO | — |
| 14 | Pages ownership, roles, invitations and membership | J3,J18,J21 | Page team invitations, acceptance, role changes/revocation and membership audit. | BUILT (unverified) | Integrated `PageTeamPanel` and `MyPageInvitations` into the canonical Studio Page workspace so the existing RLS-backed invitation, acceptance, role-change and revocation flows are reachable from the product UI. Commit `e097fbf`. Existing authenticated membership E2E and DB checks retained; runtime E2E not executable. Fix: `7e8a590` previously corrected Supabase thenable handling in PageTeamPanel. |
| 15 | Page verification, storefront and collaboration | J3,J18,J21 | Verified seller identity, review workflow, legal storefront disclosure and collaboration surfaces. | BUILT (unverified) | Integrated the review queue into protected admin finance, wired Page team/storefront controls into the Studio Page workspace, exposed only published seller identity/contact/returns/terms on the public Page route, and added browser acceptance for public disclosures. Commits `e097fbf`, `4abdca4`, `cce758d`, `6a3990d`, `d3d5efe`. Live DB grants for review/storefront RPCs PASS; runtime E2E not executable. Fix: `d3d5efe` corrects the prior `78bfe08` endpoint/UI contract mismatch (the UI requested queue listing and action-tagged reviews, while the endpoint only accepted review payloads). |
| 16 | Pages/org lifecycle E2E | J3,J18,J21 | Role matrix, revoked membership, expired invitation and ownership tests. | TODO | — |
| 17 | Discovery, profiles, preferences and follows | J1-J3 | Catalogue/search, profile persistence, preferences, follow/watch. | TODO | — |
| 18 | Community, chat, moderation and polls | J4 | Server moderation/poll contracts, realtime reconnect and permissions. | TODO | — |
| 19 | Creator application and Studio authorization | J9-J10 | Review/appeal lifecycle and complete Studio permission matrix. | TODO | — |
| 20 | Recurring schedules, reminders and programming | J14 | Recurrence/timezone/reminder lifecycle and failure handling. | TODO | — |
| 21 | Analytics ingestion, aggregation and scoped access | J19 | Accurate events, aggregation and authorization. | TODO | — |
| 22 | Artist/performance event integration | J17 | Rights-aware artist/performance workflows across media and ticketing. | TODO | — |
| 23 | Web/PWA/Expo shared contracts and parity | J22 | Auth, passes, playback and creator tools parity. | TODO | — |
| 24 | Expo OTA lifecycle and native E2E | J22 | Signed update channels, rollout/rollback and device acceptance. | TODO | — |
| 25 | verify:all orchestration and final acceptance | J1-J22 | Single command runs all suites and prints pass/fail/operator-blocked table. | BUILT (unverified) | Runner `adfb533`; package command `5b050d0`; manual workflow `32108ae`. Awaiting operator-triggered workflow run. |

## Operator-dependent acceptance

External dependencies never justify stubs. Mark these blocked only after the code and corresponding suite are complete.

| Dependency | Required Vault/environment configuration | Validation | Status |
|---|---|---|---|
| GitHub Actions Edge Function deployment | Add repository Actions secrets `SUPABASE_ACCESS_TOKEN` and `SUPABASE_PROJECT_REF` (project reference); latest deployment run confirmed both are currently empty | Push a change under `supabase/functions/` on `main`; confirm `Deploy changed Edge Functions` deploys only affected functions. Missing either secret causes a warning and safe skip. | BLOCKED: needs operator |
| Payment processor sandbox | Existing provider registry/Vault API credential, webhook signing secret and configured webhook URL | Run sandbox checkout; verify signed delivery, settlement, replay rejection, refund and reconciliation against provider dashboard and ledger | BLOCKED: needs operator |
| Media storage/transcoding | Existing media provider credentials, upload/signing secret, callback secret and webhook URL | Upload a real test asset; verify scan/transcode/publish callbacks and object metadata | BLOCKED: needs operator |
| Live streaming | Existing live provider credentials, ingest/playback configuration, webhook signing secret and URL | Start real stream, force reconnect, end stream and verify replay/playback | BLOCKED: needs operator |
| Email | Existing email provider Vault credentials and verified sender/domain | Trigger staging reminder and inspect provider delivery event | BLOCKED: needs operator |
| Push | Existing push provider credentials and registered test device token | Register test device and verify real push delivery/receipt | BLOCKED: needs operator |
| Expo/native devices | Expo/EAS credentials and physical iOS/Android devices | Install build, authenticate, test pass/playback/creator flows, deploy OTA and verify rollback | BLOCKED: needs operator |

| 2026-12-21 | CI guardrails — automatic verify and conditional Edge Function deployment | `4c712bd`, `f3c0312`, `6bb8a86`, `8ee922b` | GitHub Actions push-run inspection | `verify:all` push trigger and manual dispatch configured; superseded runs cancel to cap minutes. Changed-function deployment workflow checks `SUPABASE_ACCESS_TOKEN` and `SUPABASE_PROJECT_REF`; missing credentials warn and skip. Operator checklist updated. | This tracker update |
| 2026-12-21 | Slice 03 — finish canonical rewards | `d7eef52`, `82c2b81`, `7b2f853`, `40c5f73`, `1091343`, `59091db`, `57b2cb8`, `716cb39`, `9856f69`, `a3ff932`, `8d740e3`, `f741796`, `56f1793` | Live Supabase SQL metadata/RPC grants; authenticated Playwright spec added | PASS: non-wallet fulfillment RPC SECURITY DEFINER/service_role-only; loyalty credit/reversal idempotency indexes exist. NOT EXECUTABLE: local Deno/Playwright unavailable; no isolated J16 test identities/funded wallet. | This tracker update |
| 2026-12-21 | Slice 08 — refund and payout governance | `a70b8ad`, `71ee8e6`, `51b528b`, `7d371dc`, `e9a9aa5`, `c9b0087`, `3af9439`, `cec496f` | Live Supabase SQL metadata/RPC grants; refund/payout authenticated E2E spec added | PASS: payout transition/complete/fail RPCs SECURITY DEFINER and service_role-only; withdrawal request RPC authenticated-only. NOT EXECUTABLE: no local Playwright; real provider refund and payout fixtures unavailable. | This tracker update |
| 2026-12-21 | Slice 09 — pass, seat, wallet and subscription lifecycle | `cd5b5ad`, `802df63`, `40bd5e1`, `4a0666f`, `3b5d542`, `ba1d6a6` | Live Supabase SQL metadata/RPC grants; authenticated staging E2E spec added | PASS: seat reservation RPC SECURITY DEFINER/authenticated-only; subscription cancellation RPC SECURITY DEFINER/authenticated-only. NOT EXECUTABLE: no local Playwright or isolated paid-ticket/seat/subscription fixtures. | This tracker update |
| 2026-12-21 | Slice 14 — Page membership and invitations | `9505f83`, `429fefa`, `c6ca9bd`, `e262ad4`, `a0d68e5`, `539e465`, `7c3f1fb`, `7e8a590`, `632c112` | Live Supabase RLS/grant/index checks; authenticated Page membership E2E spec added | PASS 5/5: invitation RLS, no direct invitation reads, pending-only unique index, authenticated-only member management/team reads. NOT EXECUTABLE: local Playwright and isolated Page owner/invitee tokens unavailable. | This tracker update |
| 2026-12-21 | Slice 15 — Page verification and storefront | `de39737`, `4478383`, `78bfe08`, `73bf0aa`, `6da08de`, `dad8b04`, `39b7d9e`, `a5fcfc6`, `c2cf969`, `fc0e243` | Live Supabase RLS/grant checks; seller verification/storefront E2E spec added | PASS 5/5: verification request RLS/direct access denied, review RPC service_role-only, storefront RLS/public SELECT, owner draft read policy. NOT EXECUTABLE: local Playwright and verified staging business/Page/admin fixtures unavailable. | This tracker update |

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
| 2026-12-21 | J16 lifecycle + verify:all bootstrap | `4352628`, `adfb533`, `32108ae`, `5b050d0` | Not run — unavailable locally | Cannot run: no repository checkout; Deno, Supabase CLI, Docker and Vitest are absent; npm/Node exist but dependencies are not installed. `verify:all` now triggers on every push to `main` as well as manual dispatch (`4c712bd`). Edge Function deploy workflow added (`f3c0312`); requires `SUPABASE_ACCESS_TOKEN` and `SUPABASE_PROJECT_REF` repository secrets; deployment run `50707289852` confirmed `SUPABASE_ACCESS_TOKEN` is missing and skipped deploy. | Push-triggered run pending. |
| 2026-12-21 | Slice 03 — canonical wallet rewards | `ba0e330`, `2c651ab`, `8038cb3`, `f87e16c`, `86c14e8`, `35e5d97` | Live Supabase SQL authorization/integrity checks | PASS 9/9 read-only SQL assertions: both RPCs installed and SECURITY DEFINER; service_role EXECUTE=true; authenticated/anon EXECUTE=false; account locking, immutable ledger credit/reversal, reversal balance guard, ledger entry types and reversed status verified. Deno/Vitest/Playwright unavailable locally; runtime E2E remains TODO. | `ddae228` (evidence mapping); this correction follows. |
| 2026-12-21 | Slice 05 — J16 full E2E suite | `34275fc` | `playwright test tests/e2e/challenge-lifecycle.authenticated.spec.ts` | NOT RUN: no repository checkout or npm dependencies; Deno/Supabase CLI unavailable. Global Playwright executable is not the Node Playwright test runner (`unknown command 'test'`). Suite requires isolated staging user tokens and a funded test wallet; no live test identities/credentials supplied. | `cd76704` |
| 2026-12-21 | Slice 06 — payment webhook replay/idempotency | `4e1929d`, `0522afc`, `144cdb6`, `14a2fbc` | Live Supabase metadata/RLS/grant assertions | PASS 12/12: receipt table installed with RLS; anon/authenticated table reads and claim execution denied; service_role read/claim/complete/fail allowed; all three RPCs SECURITY DEFINER. Deno adapter tests and end-to-end provider webhook replay were NOT RUN; no repo checkout/dependencies or enabled provider sandbox credentials. | `0275a0a` |\n| 2026-12-21 | Slice 02 — atomic scoring results and dispute gate | `0b78cef`, `d4d8a1d`, `2d6ad0d`, `fdf87c1`, `a371dc2` | Live Supabase function privilege verification; authenticated Playwright E2E spec added | PASS: RPC exists, SECURITY DEFINER=true, anon/authenticated EXECUTE=false, service_role EXECUTE=true. NOT EXECUTABLE: no repository checkout/dependencies/Deno/Playwright in this session. | This tracker update |
| 2026-12-21 | Slice 04 — Creator Studio challenge workspace | `9937400`, `2a73e5b`, `fd59fa8`, `113ca33` | UI implementation; challenge list/create/transition function contract | NOT EXECUTABLE: browser build/typecheck/Playwright unavailable in this session. | This tracker update |
| 2026-12-21 | Slice 07 — payment reconciliation queue and worker | `b3e2189`, `3cb893c`, `c4a0044`, `5725c6f`, `9aed67e`, `43a1e56`, `62ac001`, `09d4c5c`, `a371dc2`, `83245c8`, `823f208` | Live Supabase RLS/grant/SECURITY DEFINER checks; real-provider Playwright E2E spec added | PASS: queue RLS=true; anon/authenticated SELECT=false; service_role SELECT=true. PASS: all five RPCs SECURITY DEFINER=true, anon/authenticated EXECUTE=false, service_role EXECUTE=true. NOT EXECUTABLE: real-provider worker E2E requires configured provider transaction; local Deno/Playwright unavailable. | This tracker update |\n| 2026-12-21 | Slice 03 — operational physical/digital reward reversal | `4bb7a74`, `733e61e`, `8098590`, `fa11035`, `a45d5b3`, `7b992f6`, `9b51a87` | Live Supabase RPC privilege/actor/disposition read-back; authenticated lifecycle E2E extended | PASS: SECURITY DEFINER=true; anon/authenticated EXECUTE=false; service_role EXECUTE=true; disposition required; actor organizer/Page membership check present. NOT EXECUTABLE: Deno/Playwright unavailable locally. | This tracker update |
| 2026-12-21 | Slice 08 — audited payout completion/failure | `4992203`, `bbde008`, `8d954bf`, `a13ed8e`, `39056f6`, `4a97e8b`, `aa2210e` | Live Supabase payout RPC privilege checks; authenticated payout E2E extended | PASS: transition/complete/fail RPCs SECURITY DEFINER and service_role-only. NOT EXECUTABLE: Deno/Playwright unavailable; external provider transfer is not integrated and remains operator-confirmed. Fix: `4992203` corrects malformed schema in prior `e9a9aa5`. | This tracker update |
| 2026-12-21 | Slice 09 — seat/wallet/subscription acceptance | `d7e61db` | Authenticated Playwright E2E extended with cancellation retry | NOT EXECUTABLE: no local Playwright runtime or staging credentials. | This tracker update |
| 2026-12-21 | Slice 14 — Page team UI integration | `e097fbf` | Integrated PageTeamPanel and MyPageInvitations into canonical Studio Page workspace | NOT EXECUTABLE: browser build/E2E unavailable locally. | This tracker update |
| 2026-12-21 | Slice 15 — seller verification/storefront UI integration | `4abdca4`, `cce758d`, `6a3990d`, `d3d5efe` | Live Supabase RPC grants; public Page browser E2E added | PASS: review/storefront RPC privileges verified earlier. NOT EXECUTABLE: browser build/E2E unavailable locally. Fix: `d3d5efe` repairs review endpoint queue/action contract. | This tracker update |

---

## Canonical OBI journey map — refreshed 2026-12-21

This section is authoritative for product success. The 25 numbered slices are implementation work packages only. The earlier legacy J1-J22 headings above use an older numbering/label scheme and must not be used to infer OBI journey status. Each step below states the user-facing screen/action, backend contract, durable effect, and required failure behavior. A journey is **BUILT (unverified)** only after every listed step has implementation, failure handling, and a written E2E spec. Phase 1 does not execute verification. Live-database inventory was read from project `dxijsbbdtwtbwdaajiyn`: public tables include profiles, follows, pages/page_members, screenings/tickets/screening_seat_reservations, live_streams, content/media_upload_sessions/media_processing_jobs, payments/payment_webhook_events/payment_reconciliation_jobs, subscriptions, personal_wallet_accounts/personal_wallet_ledger, challenge lifecycle tables, event contribution tables, and analytics_events. Functions include payment/webhook/reconciliation, ticket/seat/playback, subscription cancellation, challenge lifecycle/results/rewards, page invitations/team, media job claims, creator analytics, and wallet operations. Table/function existence alone is not proof of complete journey or UI wiring.

### Journey-to-slice map and step-level gap register

| OBI | Journey | Required user journey (screen → action → backend → durable effect → failure behavior) | Existing slices / required work |
|---|---|---|---|
| J1 | Viewer | 1. **Home/Discover** → open DeGame → load curated/live/coming-soon/replay catalogue → catalogue query/API → read published content and screening records → show useful empty state and retry on timeout. 2. **Search** → enter query and filters → search/catalogue endpoint → no write; query/index path → validate query, rate-limit, preserve filters on error. 3. **Content detail** → open creator/event card → detail endpoint → read public Page/content/event metadata → hide unpublished/private records and handle deleted content. 4. **Join** → register/sign in or continue as permitted guest → auth/session endpoint → identity/session established → expired/invalid session returns to safe sign-in continuation. | 17, 25; add slice 26 for end-to-end catalogue/search/ranking/filter/pagination/empty/error and viewer entry E2E. DB has public catalogue-related tables and analytics_events; no proof yet of complete production discovery contract or full E2E. |
| J2 | Identity | 1. **Sign up/sign in** → create account or authenticate → auth provider adapter → auth user/session → duplicate email, provider outage, invalid credentials and rate limits are recoverable. 2. **Profile setup** → edit avatar/name/handle/bio/location → profile API → profiles row persisted → validation, uniqueness conflict, upload failure and stale session handled. 3. **Preferences** → choose interests, language, privacy and notifications → preference API → preference state persisted → invalid values rejected and retries idempotent. 4. **Verification** → submit identity evidence/status request → verification endpoint → identity_verifications/audit state → private evidence, unauthorized review and rejection/appeal handled. 5. **Return** → reopen account/settings → read canonical profile/preferences → same values restored across sessions/devices. | 17, 19, 23; add slice 27 for missing profile/preferences/verification UX, persistence contract and complete authenticated E2E. DB has profiles and identity_verifications; full preference lifecycle and journey E2E not evidenced. |
| J3 | Discovery | 1. **Creator/Page detail** → open creator → Page/content read endpoint → read public Page and published content → private/deleted Page returns unavailable. 2. **Follow** → tap Follow → follow endpoint → insert unique follows relation → duplicate follow is idempotent and blocked account rejected. 3. **Following feed** → open Following → feed endpoint → read followed creators' published items → empty, pagination and deleted creator handled. 4. **Watch** → open free item → playback authorization → create/update watch_history or playback session → entitlement/visibility denial and expired URL handled. 5. **Unfollow** → tap Following → unfollow endpoint → relation removed → retry remains consistent. | 12, 14, 15, 17; add slice 28 for feed aggregation, watch-history UX, follow/unfollow failure paths and E2E. DB has pages, follows, content, watch_history; end-to-end feed/watch parity not evidenced. |
| J4 | Community | 1. **Live room/watch page** → join room → room authorization/realtime channel → participant presence/session → private event and expired entitlement denied. 2. **Chat** → send message → message service/realtime insert → durable message record → rate limit, blocked user, duplicate send and reconnect handled. 3. **Reactions** → react → reaction endpoint/realtime event → reaction state/event → duplicate/spam throttled. 4. **Poll** → vote → cast_screening_poll_vote → one valid vote recorded → duplicate vote, closed poll and invalid option rejected. 5. **Moderation** → report/block/mute/remove → moderation endpoint → moderation/audit state → only authorized moderators may act; reconnect restores state. | 18, 25; add slice 29 for durable chat/moderation/report/block/mute and room realtime E2E. DB has screening_chat_messages, screening_comments, screening_polls/options/votes and watch_party rooms; full moderation/realtime client path not yet evidenced. |
| J5 | Ticketing | 1. **Event detail** → choose ticket/pass → event/ticket availability endpoint → read capacity/pricing → unavailable/closed event blocks purchase. 2. **Checkout** → select quantity/seat and payment method → provider-neutral order/seat hold → create pending payment/order and reservation → sold-out race, duplicate request and invalid amount handled. 3. **Pay/claim** → complete checkout or claim free pass → payment fabric/claim RPC/webhook → settled payment plus ticket/entitlement → signed webhook, replay, decline and late payment compensation. 4. **My Tickets** → retrieve pass/QR → entitlement endpoint → ticket/entitlement read → owner-only access, revoked/refunded/expired pass denied. 5. **Refund/cancel** → request eligible refund → refund adapter and ledger → refund/audit/entitlement update → provider failure/replay leaves consistent state. | 06, 07, 08, 09, 25; add slice 30 for order-to-ticket canonical reconciliation, pass retrieval/QR and full decline/refund/replay E2E. DB has tickets, user_ticket_entitlements, payments, payment_webhook_events, payment_refunds, seat reservations; provider and full viewer journey remain operator/runtime dependent. |
| J6 | Playback | 1. **My Tickets/event page** → select live/replay → entitlement check → read ticket/pass → expired/revoked entitlement denied. 2. **Player** → request playback → authorize-live-playback/get-playback-url → create playback session and issue short-lived signed URL → no raw origin credentials; URL expiry refreshes safely. 3. **Watch** → play/pause/seek → media/CDN adapter → playback telemetry/watch history → provider outage, DRM failure and network loss show recover/retry. 4. **Replay** → reopen after event → replay authorization → playback session → replay only after publication and entitlement check. | 11, 12, 13, 25; add slice 31 for complete player session/refresh/replay UX, error recovery and E2E. DB has screening_playback_sessions, watch_history, tickets and live streams; signed provider/device acceptance not complete. |
| J7 | Monetisation | 1. **Wallet** → view balance → wallet read endpoint → read personal_wallet_accounts/ledger → currency isolation and unavailable wallet handled. 2. **Top up** → choose amount/provider → payment adapter → pending top-up order → invalid amount, provider decline and replay rejected. 3. **Gift/tip overlay** → choose gift/amount and send → contribution/gift endpoint → debit/credit ledger and event contribution record → insufficient funds, duplicate send and refund handled. 4. **Creator view** → view received gifts/tips → creator feed/analytics endpoint → read credited ledger/contributions → scope limited to owner/team roles. | 06, 07, 08, 09, 21; add slice 32 for gift catalog/send/receipt UX, canonical ledger reconciliation, reversal and E2E. DB has creator_gift_catalog, event_contributions, wallet ledger/accounts; no complete gift-specific viewer-to-recipient E2E evidenced. |
| J8 | Membership | 1. **Creator Page** → open Membership → plans endpoint → read active subscription plans → unavailable plans shown safely. 2. **Join** → select tier and checkout → provider-neutral checkout → pending subscription/payment → decline/replay/duplicate checkout handled. 3. **Entitled access** → open members-only content → entitlement resolver → active subscription/period grants access → expired/paused/failed renewal denied. 4. **Manage** → cancel/change tier → subscription lifecycle endpoint → cancellation/period-end state persisted → retry idempotent and access remains until canonical expiry. 5. **Refund/renew** → webhook/renewal/refund → payment fabric and reconciliation → subscription and ledger updated → replay, failed renewal and refund revoke entitlement consistently. | 06, 07, 08, 09; add slice 33 for tier purchase/change, renewal, grace/failed-payment and refund lifecycle E2E. DB has subscriptions/plans and cancellation RPC; checkout/renewal/refund provider proof remains outstanding. |
| J9 | Creator onboarding | 1. **Creator onboarding** → review eligibility and requirements → creator-onboarding endpoint → eligibility read → ineligible reasons actionable. 2. **Application** → submit details/evidence → application endpoint → creator application/case and audit persisted → duplicate, missing evidence and upload errors handled. 3. **Review** → reviewer opens queue and approves/rejects/requests changes → protected review endpoint → status/audit and role grant → unauthorized reviewer denied and decision immutable/audited. 4. **Appeal/resubmit** → applicant supplies missing evidence/appeal → lifecycle endpoint → updated application history → invalid transition and deadline handled. | 19; add slice 34 for complete creator application schema/API/reviewer/applicant UI, appeal, permission checks and E2E. DB has creator_verification_cases/audit and KYC/business verification functions; end-to-end creator application lifecycle not established. |
| J10 | Creator activation | 1. **Approval result** → open creator dashboard → creator entitlement/context endpoint → read approved role/grants → pending/rejected account cannot enter restricted Studio. 2. **Studio entry** → open Studio → authorization endpoint → resolve owner/member/role capabilities → stale session and revoked grant denied. 3. **First workspace setup** → configure Page/profile/payout/tax/rights → profile/Page/settings endpoints → canonical creator workspace records → incomplete legal/payment details block only dependent actions. 4. **Team access** → invite collaborator and assign role → Page/Studio invitation endpoints → invitation and membership records → expired/revoked invite and privilege escalation denied. | 14, 15, 16, 19; add slice 35 for approval-to-capability grant, Studio context/role matrix, onboarding checklist and E2E. DB has studio_accounts/memberships/invitations, pages/page_members and invitation RPCs; complete creator-approval-to-Studio journey not proven. |
| J11 | Publishing | 1. **Studio Create** → select short-form/video/vlog → upload-intent endpoint → media_upload_sessions/object metadata → unauthorized type/size rejected. 2. **Upload** → multipart upload/resume → storage provider adapter → object parts/session state → interrupted upload resumes or safely expires. 3. **Processing** → submit asset → ingest/scan/transcode worker → media_processing_jobs and asset status → malware/rights/transcode failure quarantines and retry is bounded. 4. **Edit metadata** → title/thumbnail/visibility/rights → content API → content and rights declaration persisted → missing rights or invalid metadata blocks publish. 5. **Publish** → publish → publish_creator_content → published catalogue entry → idempotent publish and moderation/rights denial. 6. **View** → open published item → discovery/playback APIs → watch history/analytics → deleted/private item inaccessible. | 10, 12, 13; add slice 36 for end-to-end editor, multipart resume, scan/rights/transcode retry, publish and creator/viewer E2E. DB has media upload/jobs/content/rights tables and media workers; full UI and provider acceptance not evidenced. |
| J12 | IRL broadcasting | 1. **Studio Live/mobile broadcast** → configure title/vertical format/audience → live session endpoint → live_streams/stream_configs → missing rights or role denied. 2. **Go live** → request ingest credentials/start → provider registry adapter → provider-bound session state → provider unavailable returns actionable state, never fake credentials. 3. **Broadcast** → heartbeat/chat/reactions → webhook/session/realtime APIs → stream event log and analytics → duplicate start, lost network and reconnect handled. 4. **End** → stop stream → provider stop/webhook → terminal stream state and replay job → repeated stop idempotent. 5. **Replay** → publish replay → media pipeline → replay asset/content → processing failure retryable. | 11, 12, 13; add slice 37 for mobile broadcaster UX, heartbeat/reconnect/stop, webhook state machine and device/provider E2E. DB has live_streams, stream_configs and stream_provider_event_logs; actual provider/device credentials are operator dependency only after adapter and tests exist. |
| J13 | Paid content | 1. **Content detail/paywall** → inspect price/access → content entitlement endpoint → read offer and ownership → unpublished/unsupported offer blocked. 2. **Purchase** → checkout → payment fabric → payment/order and content entitlement → decline, replay and duplicate purchase safe. 3. **Playback** → request paid asset → entitlement + signed media URL/DRM → playback session → expired signed URL refresh, revoked entitlement and provider outage handled. 4. **Library** → reopen purchased VOD → ownership endpoint → durable entitlement lookup → refund/revocation removes access consistently. | 06, 07, 08, 10, 12, 13; add slice 38 for paid VOD offer/checkout/entitlement/library and refund-to-access E2E. DB has content, payments, tickets/entitlements and media jobs; paid-VOD entitlement contract/UI not proven. |
| J14 | Recurring programming | 1. **Studio schedule** → create series/show and recurrence → schedule API → series/occurrence records → invalid recurrence/timezone rejected. 2. **Calendar** → view/edit occurrence → calendar API → occurrence state → DST/timezone edits do not duplicate or shift unexpectedly. 3. **Reminder settings** → opt in/out → notification API/outbox → reminder preference and delivery job → duplicate reminder deduplicated. 4. **Notify** → dispatch reminder → email/push provider adapter → delivery attempts/outbox state → provider outage retries/dead-letter and cancellation suppresses send. 5. **Join episode** → open reminder/event → event/ticket/playback journey → attendance/pass state → cancelled event routes to clear notice/refund. | 20, 25; add slice 39 for recurrence schema/worker, timezone/DST and reminder preference/delivery E2E. DB has event_notification_outbox and push/email delivery infrastructure; recurrence model and complete reminder journey not evidenced. |
| J15 | Virtual cinema | 1. **Cinema/Screenings** → browse upcoming screening → screening catalogue API → read screenings/catalogue → cancelled/private screening hidden. 2. **Screening detail** → choose seat/pass → seat reservation endpoint → reservation hold → contention, timeout and expiry handled. 3. **Checkout** → pay/claim → payment provider fabric → ticket/seat/payment/entitlement → late payment releases/compensates hold. 4. **Watch party** → join screening/chat/poll → room/realtime APIs → playback session, chat and votes → unauthorized participant, reconnect and duplicate vote handled. 5. **Replay** → watch replay → playback authorization → playback session/history → entitlement and URL expiry enforced. | 09, 11, 12, 13; add slice 40 for cinema discovery/seat/pass/player/replay and realtime party end-to-end E2E. DB has screenings, seats, reservations, tickets, chat, polls and playback sessions; complete buyer-to-viewer acceptance not established. |
| J16 | Challenges and competitions | 1. **Challenge discovery** → browse rules/prizes/deadlines → challenge list/detail endpoint → read published challenge → draft/private/closed challenge hidden. 2. **Creation** → organizer configures eligibility, entry limits, dates, rubric, rules and rewards → lifecycle endpoint → challenge plus audit records → invalid schedule/rules/prize budget rejected. 3. **Entry** → participant accepts rules and enters → registration endpoint → unique challenge entry → duplicate entry, eligibility and capacity denied. 4. **Submission** → upload/link submission before deadline → submission endpoint/media adapter → challenge_submissions record → late/invalid/rights-violating submission rejected and upload retry safe. 5. **Judging** → authorized judge scores against rubric → scoring endpoint → challenge_scores and audit → self-score, duplicate/unauthorized score and out-of-range score denied. 6. **Results** → organizer resolves disputes and publishes ranking → atomic result RPC → challenge_results and status transition → unresolved disputes block publication; retry idempotent. 7. **Rewards** → fulfill wallet/loyalty/physical/digital reward → canonical ledger/reward RPC → reward fulfillment/audit → insufficient funds, delivery failure and reversal recorded. 8. **Disputes** → entrant files dispute/appeal; organizer resolves → dispute lifecycle endpoint → challenge_disputes and audit → duplicate, late and unauthorized appeal rejected. | 01-05; slice 03 built but unverified. Add slice 41 for missing participant/judge/viewer UX, rubric/scoring UI, appeal lifecycle and full role-based E2E. Live DB contains challenges, entries, submissions, judges, scores, results, disputes, rewards and audit events; E2E spec exists but runtime not run. |
| J17 | Artist experiences | 1. **Artist/Page profile** → browse artist and upcoming experience → Page/event catalogue → read artist/Page and events → unpublished or rights-restricted event hidden. 2. **Create performance** → organizer configures concert/performance and rights → event/media endpoints → event, rights declarations and schedule → missing licence/rights blocks publish. 3. **Publish/promote** → publish event and media → lifecycle/content endpoint → public listing and notifications → failed publish/notification retry. 4. **Ticket/access** → buy or claim entry → ticket/payment fabric → ticket and entitlement → payment/seat failure handled. 5. **Attend/watch** → enter live performance/replay → live/playback authorization → session and attendance/analytics → stream outage, expired pass and replay expiry handled. 6. **Closeout** → review attendance/revenue/rights obligations → analytics/settlement APIs → event ledger and audit → unsettled or disputed amounts held. | 10-13, 22; add slice 42 for artist event creation, rights, event commerce, performance UI and lifecycle E2E. DB has content rights, live streams, events/screenings and payment tables; complete artist experience lifecycle not proven. |
| J18 | Organisation | 1. **Studio Page workspace** → create/claim Page → Page API → pages and owner membership → duplicate handle/ownership conflict handled. 2. **Verification** → submit seller/business evidence → verification endpoint → page_verification_requests/business_verifications → private evidence and reviewer authorization enforced. 3. **Team** → invite, accept, change role, revoke → invitation/team RPCs → page_invitations/page_members audit → expired invite, last-owner protection and escalation denied. 4. **Storefront** → publish legal seller identity, contact, terms, returns → storefront endpoint → page_storefronts published snapshot → incomplete disclosures prevent publish. 5. **Operate** → collaborate across Studio modules → role-aware APIs → audit and scoped records → revoked membership immediately loses access. | 14, 15, 16; add slice 43 for Page creation/claim/ownership transfer, collaboration lifecycle and complete org E2E. DB has pages, page_members, invitations, verification and storefront tables; ownership transfer/claim and full journey E2E gaps remain. |
| J19 | Analytics | 1. **Creator analytics** → open dashboard and select date range → analytics endpoint → read scoped analytics_events/aggregates → invalid range/timezone rejected. 2. **Content performance** → filter by content/event → aggregation endpoint → event-derived views/watch/conversion totals → duplicate/out-of-order events deduplicated. 3. **Audience** → inspect followers/members/engagement → scoped analytics endpoint → aggregate follow/subscription/attendance data → privacy threshold and role scope enforced. 4. **Export** → request report → export endpoint → generated report metadata/audit → large export rate-limited and retryable. 5. **Refresh** → compare updated data → ingestion/aggregation job → aggregate watermark → stale data visibly labelled and failed job recoverable. | 21; add slice 44 for analytics event contracts, aggregation freshness, audience/content/revenue breakdown and scoped E2E. DB has analytics_events and creator/admin analytics functions; end-to-end ingestion-to-dashboard accuracy not proven. |
| J20 | Payout | 1. **Earnings** → open balance/available funds → wallet/earnings endpoint → read ledger and holds → pending/disputed funds excluded. 2. **Payout setup** → configure verified beneficiary → provider-neutral payout destination adapter → protected Vault reference/config → no raw secrets exposed; invalid/unverified destination rejected. 3. **Request** → request payout → withdrawal RPC → withdrawal_requests and balance hold → insufficient balance/duplicate request rejected. 4. **Approval** → authorized reviewer approves → separation-of-duties endpoint → immutable audit/approval state → requester cannot approve own payout. 5. **Transfer** → provider payout adapter initiates transfer → provider reference and settlement state → idempotent transfer; timeout reconciled before retry. 6. **Closeout** → mark paid/failed and inspect receipt → payout endpoint/webhook/reconciliation → ledger settlement/release and audit → provider failure restores/retains correct hold; disputes route to manual review. | 06-08, 21; add slice 45 for provider-neutral payout initiation, reconciliation and real provider E2E; operator config only after adapter and suite are built. DB has withdrawal_requests, ledger and payout RPCs; provider transfer initiation remains absent/operator-confirmed. |
| J21 | Creator business | 1. **Creator workspace** → manage Page/team/content catalogue → role-scoped APIs → canonical Page/member/content state → revoked roles denied. 2. **Business operations** → review orders, memberships, events and gifts → commerce APIs → canonical order/ledger state → refunds and disputes remain auditable. 3. **Finance** → reconcile revenue, fees, refunds and liabilities → reconciliation/analytics endpoints → finance aggregates and audit → mismatch/late webhook enters exception queue. 4. **Growth** → manage campaigns/referrals/partner activity → campaign/referral APIs → attribution/commission ledger → self-referral/fraud and duplicate attribution denied. 5. **Governance** → manage team, verification, rights and compliance → protected lifecycle APIs → audit history → least-privilege role and owner controls. | 07, 08, 14-16, 19, 21, 22; add slice 46 for creator business operating console, revenue/referral attribution, exception queue and E2E. DB supports Page/team, commerce, reconciliation and analytics primitives; unified business operations journey not evidenced. |
| J22 | Continuity | 1. **Web/PWA sign-in** → authenticate and install/use PWA → shared auth/session contract → same account identity → offline/stale session handled. 2. **Native sign-in** → install Expo app and authenticate → shared auth contract → same profile/session/permissions → secure token storage and refresh/revocation. 3. **Cross-device pass/playback** → open purchased pass and resume content → shared ticket/playback APIs → same entitlement and watch state → expired pass/signed URL handled. 4. **Creator continuity** → open Studio/Page/content → shared creator APIs → same role and workspace data → revoked role immediately denied. 5. **OTA update** → receive signed update → Expo update channel/manifest → installed update version metadata → interrupted update rollback and channel compatibility. 6. **Offline recovery** → reconnect and resume → sync/reconciliation APIs → deduplicated queued actions → conflict, duplicate submit and expired session surfaced without data loss. | 23, 24; add slice 47 for cross-platform auth/pass/playback/creator parity, offline recovery, secure OTA rollout/rollback and device E2E. DB has release/platform metadata and shared domain tables; native app and OTA operator/device acceptance not evidenced. |

### Refreshed journey status — code + live database inventory, not the Dec 21 status labels

Status is intentionally **PARTIAL** until the full step list above has code, failure handling and a written journey E2E. Live DB inventory confirms the listed table/function primitives where noted; it does not establish that all UI actions are wired. Existing E2E files currently cover selected slices only (challenge lifecycle/security, Page membership, Page verification/storefront, payment reconciliation, seat/wallet/subscription, refund/payout, premiere week, creator OS, event timezone, demo catalogue and authenticated navigation). No journey has a complete passing runtime journey in this Phase 1 build-only run.

| Journey | Refreshed status | Concrete current evidence | Principal uncovered steps |
|---|---|---|---|
| J1 Viewer | PARTIAL | Public content/screening catalogue tables; demo catalogue E2E spec | Real discovery/search/filter/ranking/pagination and viewer sign-in continuation E2E |
| J2 Identity | PARTIAL | profiles, identity_verifications; auth screens | Profile/preferences persistence and verification applicant/reviewer journey |
| J3 Discovery | PARTIAL | pages, follows, content, watch_history; Page membership specs | Follow feed/watch UI and private/deleted/expired edge E2E |
| J4 Community | PARTIAL | chat/poll tables and vote RPC | Full realtime room/chat moderation/block/report/reconnect UI and E2E |
| J5 Ticketing | PARTIAL | tickets, seat reservations, payments, webhook/reconciliation functions; purchase E2E | End-to-end checkout-to-pass retrieval/QR/refund and provider-bound suite |
| J6 Playback | PARTIAL | playback sessions, authorization and URL functions | Player refresh, DRM/CDN failure recovery and full entitlement E2E |
| J7 Monetisation | PARTIAL | wallet/ledger, gifts catalog, contributions | Gift send/receipt/refund and viewer-to-creator E2E |
| J8 Membership | PARTIAL | subscriptions/plans and cancel RPC; subscription E2E | Checkout, renewal, failed payment, tier change and refund entitlement E2E |
| J9 Creator onboarding | PARTIAL | creator verification/KYC tables and review functions | Canonical application, evidence, appeal and reviewer journey |
| J10 Creator activation | PARTIAL | Studio accounts/members/invitations and Page team UI | Approval-to-grant and complete Studio role matrix |
| J11 Publishing | PARTIAL | media upload/job tables and ingest functions | Full editor, multipart recovery, rights/scan/transcode/publish UI and E2E |
| J12 IRL broadcasting | PARTIAL | live_streams, stream_configs, provider event log and webhook | Mobile broadcaster, reconnect lifecycle and provider/device E2E |
| J13 Paid content | PARTIAL | content/media/payment/entitlement primitives | Paid VOD offer, checkout, entitlement, library and refund-to-access flow |
| J14 Recurring programming | PARTIAL | notification outbox and dispatch infrastructure | Recurrence model, DST-safe occurrence generation and reminders |
| J15 Virtual cinema | PARTIAL | screenings, seats, reservations, tickets, chat/polls/playback | Complete discovery-to-seat-to-watch/replay journey |
| J16 Challenges and competitions | PARTIAL | full lifecycle tables/RPCs and authenticated/security E2E specs | Participant/judge/viewer UI, rubric/appeal completeness and runtime E2E |
| J17 Artist experiences | PARTIAL | content rights, live, screening and payment primitives | Artist event lifecycle and rights-aware performance UI |
| J18 Organisation | PARTIAL | Page ownership/team/invitation/verification/storefront; authenticated specs | Claim/transfer, collaboration and full organisation E2E |
| J19 Analytics | PARTIAL | analytics_events and creator/admin analytics functions | Ingestion-to-aggregate freshness, detailed dashboards and accuracy E2E |
| J20 Payout | PARTIAL | withdrawal requests, separation-of-duties RPCs, admin payout UI | Provider-neutral transfer initiation adapter, reconciliation and provider E2E |
| J21 Creator business | PARTIAL | Page/team, payment reconciliation, analytics and finance primitives | Unified operating console, attribution/referrals and exception management |
| J22 Continuity | PARTIAL | shared web/PWA domain contracts and platform release metadata | Expo app, offline sync, OTA rollout/rollback and physical-device E2E |

### New gap-derived TODO slices

These are additional tasks, not a new success metric. They are created from the uncovered user steps above and must be implemented in Phase 1 before any journey can be marked BUILT (unverified).

| # | TODO slice | Journeys | Required gap closure |
|---|---|---|---|
| 26 | Viewer discovery and catalogue journey | J1 | Search, filters, sort, pagination, live/coming-soon/replay states, empty/error/rate-limit handling and full viewer E2E. |
| 27 | Identity, profile, preferences and verification | J2 | Profile/preferences persistence, verification submission/status/rejection/appeal UI, privacy and session failure paths, E2E. |
| 28 | Follow graph, feed and watch continuity | J3 | Following feed, follow/unfollow UI, watch history/resume and private/deleted/duplicate handling, E2E. |
| 29 | Community realtime and moderation | J4 | Durable chat, moderation/report/block/mute, reconnect/replay, rate limiting and moderator permission E2E. |
| 30 | Ticket order-to-pass lifecycle | J5 | Canonical order reconciliation, pass/QR retrieval, refund/compensation and full checkout-to-ticket E2E. |
| 31 | Playback player and recovery | J6 | Player lifecycle, signed URL refresh, DRM/CDN outage recovery, replay authorization and E2E. |
| 32 | Gifts and tips lifecycle | J7 | Gift selection/send/receipt, ledger reconciliation, refund/reversal and sender/recipient E2E. |
| 33 | Subscription commerce lifecycle | J8 | Tier checkout/change, renewal/grace/failure/refund and entitlement revocation E2E. |
| 34 | Creator application and appeals | J9 | Application/evidence/review/appeal schema/API/UI, role guards and E2E. |
| 35 | Creator activation and Studio permission matrix | J10 | Approval-to-capability grants, Studio context, first-run setup and team role E2E. |
| 36 | Publishing editor and media lifecycle | J11 | Upload/resume, scan, rights, transcode, metadata, publish and failure/retry E2E. |
| 37 | Mobile IRL broadcast lifecycle | J12 | Mobile vertical broadcaster, provision/start/heartbeat/reconnect/stop/replay and provider/device E2E. |
| 38 | Paid VOD commerce and entitlement | J13 | Offers, purchase, entitlement, library, signed playback and refund/revocation E2E. |
| 39 | Recurring programming and reminders | J14 | Series/recurrence/occurrences, DST-safe generation, preferences, email/push retry and cancellation E2E. |
| 40 | Virtual cinema complete viewer journey | J15 | Catalogue, seat hold, checkout, party/chat/polls, player and replay E2E. |
| 41 | Challenges and competitions experience completion | J16 | Participant/judge/viewer UX, rubric/scoring, appeal/dispute completion and full lifecycle E2E. |
| 42 | Artist performance experience lifecycle | J17 | Artist event setup, rights, promotion, ticketing, live/replay, closeout and E2E. |
| 43 | Organisation ownership and collaboration completion | J18 | Page claim/transfer, team lifecycle, verification/storefront/collaboration and E2E. |
| 44 | Analytics ingestion-to-dashboard completion | J19 | Event contracts, dedupe, aggregates, freshness, filters/export/privacy and E2E. |
| 45 | Provider-neutral payout initiation and reconciliation | J20 | Payout adapter using existing provider fabric/Vault, idempotent transfer/reconciliation/failure, provider-bound E2E; operator config blocked only after code. |
| 46 | Creator business operating console | J21 | Unified operations, commerce/finance/referrals/attribution, exceptions and role-scoped E2E. |
| 47 | Web/PWA/Expo continuity and OTA | J22 | Shared auth/pass/playback/creator parity, offline sync, signed OTA rollout/rollback and device E2E. |

### Phase 1 execution rule — journey gate

- Build slices 08 and 10-24 as applicable, then slices 26-47, while reusing existing code and avoiding duplicate systems. Slice 25 is only the runner and is not a journey.
- A journey can move from PARTIAL to BUILT (unverified) only when every numbered step has a real implementation, all listed failure paths are handled, and a journey-level E2E spec exists. Do not count an unrelated slice's spec as journey coverage.
- Operator-blocked means only the external provider/device action is blocked after provider-neutral code, configuration path, and provider/device E2E spec are committed. The remaining code steps must still be built.
- No verification or CI repair in Phase 1. Runtime acceptance remains Phase 2.


### Phase 1 progress — J1 Viewer / Slice 26

- **Slice 26 — BUILT (unverified)** — catalogue search, category/status filtering, deterministic date/title/rating sorting, bounded pagination, filter reset, and retryable catalogue error state are implemented in `src/pages/Cinema.tsx`. Added `tests/e2e/viewer-discovery-journey.spec.ts` for catalogue discovery interactions and conditional retryable error-state behavior. No runtime verification was run in Phase 1.
- **J1 Viewer remains PARTIAL**: unauthenticated viewers now receive account-continuation CTAs on both canonical content detail (`/content/:id`) and premiere detail (`/movie/:slug`) pages. Both preserve the exact internal detail URL in `/auth?next=...`. The existing Auth page already validates internal return paths, navigates back after successful sign-in/session establishment, and carries the return path through the signup email redirect/resend flow. The E2E spec now covers home → premiere detail → sign-in return-path preservation, as well as catalogue → content detail → sign-in → signup-screen navigation. These are written specs only; they were not run in Phase 1.
- **Remaining J1 gaps**: real authenticated sign-in and email-confirmation return acceptance; guest ticket checkout and failure/recovery acceptance against the real payment boundary; both home → premiere detail and catalogue → content detail routes need deterministic real-data coverage (specs skip when the live catalogue has no eligible item); and the complete viewer journey must cover the guest continuation and session failure/recovery states. Keep J1 PARTIAL until all numbered steps, failure handling and journey-level E2E coverage are implemented. No verification or CI was run.

## J22 — Cross-device continuity and recovery (reconciled to Obi inventory item 22)

The existing J22 body is the intended scope; the former “undefined” heading was a mapping/title defect, not an empty journey. Preserve the existing scope and numbering. J22 covers shared auth/pass/playback/creator APIs, native OTA lifecycle, web/PWA/Expo continuity, offline/network-drop recovery, expired sessions/passes, interrupted update/rollback, denied access and cross-device state consistency. It maps to canonical Obi inventory item 22: repeat core viewer/creator journeys across web/PWA/native, including failure, recovery and denied-access cases.

Creator continuity uses the same canonical viewer identity with Creator → Affiliate → Partner progression. Page is the public creator/organisation destination; Page creation is separate from creator capability approval. Page KYB/company review and approved company payout account gate Page ticket-selling/withdrawal eligibility and Page authenticity. Verified team-member affiliation requires active membership of a verified Page. Preserve canonical ticket, entitlement, wallet, ledger, auth and media contracts; no duplicate identity or Channel model.

Acceptance includes sign-in/session refresh/revocation, pass retrieval/playback continuity, creator Studio/Page access, role revocation, offline sync/retry/deduplication, OTA compatibility/interruption/rollback, expiry and denied-access cases across supported web/PWA/Expo devices. Record route/API/domain/DB/provider mappings and exact T1–T5 + PG evidence. Do not mark J22 VERIFIED from source presence or build success alone.

## FOUNDER CORRECTION — Unified Page, content classification and paid screenings (2026-12-29)

This founder correction supersedes conflicting earlier wording in this file, including any earlier statement that paid-VOD was unresolved or excluded. The approved model is one Page system differentiated by category. A viewer uses the existing personal account, applies for Creator capability, and after individual Creator approval and KYC may create a Creator Page. The same viewer account manages Creator capability and Page through the profile/Page switcher and Studio; no second login or creator identity. Page categories include Public Figure, Individual Creator, Company/Studio, Event Organizer, Church/NGO, School and other approved categories. Category determines presentation, fields and eligibility, not separate Page products. Personal Creator KYC/payout and organisation Page KYB/company payout are distinct seller profiles.

Content is unified and classified, not boxed into fixed Film/Series silos. Film, series, episode, short, clip, livestream, replay, podcast, premiere/screening and other formats are content types/metadata. A unified Studio Create flow captures format, category, genre/topic, audience, language, rights, metadata, availability, access and monetisation. Content is surfaced contextually in Page Home, Videos, Live, Discover, search, collections or event/premiere contexts. Films & Series may be a contextual collection/filter, never a restrictive product silo or mandatory top-level Page tab. Creators can upload videos for scheduled ticketed screenings/premieres, publish free or paid VOD, and convert eligible completed livestream recordings into replay/VOD with separate access/ticket configuration.

An approved, individually KYC-cleared Creator can create/manage their Page with the same viewer account and sell tickets for eligible screenings, premieres and events once the relevant seller/payout onboarding is approved. For an individual creator, KYC and personal payout verification are required; for a business/organisation Page, KYB, ownership/authority review and Page company payout account are required. Eligibility is enforced per seller/payee and transaction, not inferred from Page creation or a badge. Paid VOD/replay and paid premiere/screening access are first-class capabilities using the canonical ticketing/entitlement system. DeGame provides platform infrastructure; creator/organiser is seller of record and checkout/receipts disclose “Sold by [verified legal name]”. No general physical goods/services marketplace. Server-verified settlement creates entitlements; refunds/chargebacks/revocations use canonical ledger.

Page authenticity remains owner-requested and gated by relevant KYB/company review and approved company payout account. Team affiliation requires active membership of a verified Page. Trust/Paid/Merit badges stay distinct; paid status never grants Trust. Chat/comments show one contextual badge; profile/Page shows full applicable set. Audience/Tickets/Live/Watch milestones use Bronze/Silver/Gold/Diamond; virtual plaque first, physical after review. Affiliate and fan/promoter referrals apply to eligible paid ticket/screening sales; settle after verified payment and reverse on refund/chargeback.

Use one category-aware public Page shell. Core destinations may include Home, Videos, Live, Events and About; Shorts, podcasts, films/series, replays, collections and premieres are contextual to content and capability, not fixed silo tabs. Preserve Home, Discover, Create, Inbox, You; My Seats, Studio and Admin. Unified Create supports upload/publish, short/clip, format metadata, live/schedule, replay/VOD, podcast and event/screening/premiere.

Reconcile Obi and controls to cover Creator approval → same-account Page creation → content classification → free/paid upload → scheduled paid screening → live broadcast → recording/replay → paid VOD → ticket purchase/entitlement/refund → seller-of-record disclosure → payout eligibility. This scope decision does not authorize production DB/payment/credential changes or deployment.

## 2026-12-31 — Cross-program Admin accessibility checkpoint

- PRP-03B added accessible title/description semantics to both Admin mobile navigation drawers and a source regression test. Commits: `6eed43bc`, `6cff3e55`.
- This is a cross-cutting Admin control-plane improvement; it does not complete or advance any Obi journey step. All existing J1–J22 statuses and acceptance requirements remain unchanged.
- T1 source checks passed (Admin suite 6/6, targeted ESLint, root typecheck). Mobile/browser/device T2 acceptance remains NOT TESTED; no Obi step is marked DONE.
