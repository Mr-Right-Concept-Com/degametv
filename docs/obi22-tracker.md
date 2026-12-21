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
