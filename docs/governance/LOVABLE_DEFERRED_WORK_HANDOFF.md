# DeGameTV — Lovable Deferred Migration & Backend Contract Handoff

**Prepared:** 2026-12-16  
**Repository:** `Mr-Right-Concept-Com/degametv`  
**Branch:** `main`  
**Canonical Supabase project:** `degametv` / `dxijsbbdtwtbwdaajiyn` (ACTIVE_HEALTHY, eu-west-1, PostgreSQL 17.6.1)  
**Purpose:** Preserve database reconciliation findings and the backend contracts that block full P0–P5 product completion. This is a handoff document, not a migration or authorization to mutate production.

## 1. Founder-approved operating constraints

- Reuse the existing canonical Supabase project, Auth and data. Do not provision a second cloud project, paid branch, duplicate identity store or replacement authentication system.
- Supabase is the current implementation behind replaceable database/Auth adapters. Keep SDKs, URLs and keys in integration/configuration boundaries; product/domain modules use stable contracts.
- No production DDL, migration-history edits, data mutation, Auth user mutation, secret rotation or provider changes without explicit approval.
- No hardcoded providers, commission rates, milestone thresholds, role grants, wallet balances or mock records presented as real.
- No duplicate wallet, ledger, badge registry, organization identity or referral accounting.
- Follow Inspect → Reuse → Wire → Unify → Harden.
- ADR-017 T1–T5 verification applies. Local disposable database evidence is not production certification.

## 2. Existing migration reconciliation blocker

- Repository migration inventory: 277 files.
- Prior read-only comparison: remote migration history had 275 records.
- Duplicate/impossible timestamps and draft migrations were identified. Reconcile all file hashes, names, versions, remote history, permissions and applied status before modifying anything.
- Local replay previously stopped at `20261118121500_persist_live_event_format_metadata.sql` with:
  `create_creator_submission metadata contract changed; refusing unsafe replacement`.
- The live `create_creator_submission(jsonb)` function already contains the later `content_context`, `live_event_format` and `release_strategy` metadata fields. Compare the exact predecessor state at replay boundary; do not weaken or remove the guard and do not rewrite applied migration history.
- GitHub Phase 2 / Quality Gate runs have also reported:
  - Remote disposable DB bootstrap blocked because the admin-managed OIDC test-control variables are absent.
  - Local Supabase stack startup/replay has failed in the migration job.
  - Protected authenticated browser E2E does not run when the control-plane fixture bootstrap fails.
- Do not redirect the remote disposable DB job at production. Do not create another cloud Supabase project. Use the repo's isolated local Supabase/PostgreSQL stack for destructive migration replay and security fixtures once the migration chain is reconciled.

## 3. Current database facts confirmed read-only

### Public catalogue and RLS
- `public_screenings_catalog` and `public_content_catalog` are configured with `security_invoker=true` and `security_barrier=true`.
- The underlying public screening SELECT policy exposes only published, public/unlisted, non-invite-only events.
- Public content SELECT is published-only.
- No creator-owned SELECT policy for unpublished/draft content was found. Existing Creator dashboard/catalogue queries cannot reliably list drafts or pending content. Do not bypass RLS with client credentials.
- No public creator/profile/organization/seller view or public creator profile RPC was found.
- `profiles`, `creator_verification_cases` and `studio_accounts` are owner/admin-scoped. These contain KYC/KYB, legal, banking and verification information; never expose raw identity evidence on public pages or checkout.

### Financial contracts
- Existing public platform setting `commission_rates` is marked public and currently provides Creator/Business fee fractions. The UI must read the configuration dynamically; do not embed the values in application code.
- `wallet_balance_by_currency(uuid)` is the canonical balance RPC. It checks the requested user against `auth.uid()` (or super-admin), groups by currency, separates escrow and withdrawable amounts, and accounts for non-rejected/non-failed withdrawals.
- `wallet_ledger` SELECT is scoped to the authenticated user's own `user_id` or super-admin.
- Keep creator earnings, referral commissions, reversals and withdrawals in the existing wallet/ledger system. Do not introduce a parallel wallet or balance calculator.

### Screening creation/pricing
- Existing `create_creator_screening` RPC is SECURITY DEFINER and performs the approved creator ownership check. It inserts canonical `base_price` and `base_currency` from the supplied location pricing in the screening creation transaction.
- `screenings` has no creator UPDATE RLS policy. A client-side post-create update to legacy price columns was removed from StudioSubmit. Do not restore it.
- The current live creation flow uses the existing `manage-live-pricing` Edge Function for admission/replay configuration. If this post-create step fails, the UI now reports a published-but-incomplete warning. A server-side atomic readiness/publish gate remains a backend improvement.

### Seat reservation lifecycle
- Existing `reserve_screening_seat` is SECURITY DEFINER but requires `auth.uid()`, exactly one ticket/order binding and a 1–20 minute hold.
- Pending guest/live payment orders are validated before a held reservation is inserted.
- A partial unique index protects each screening/seat while status is held or confirmed.
- `screening_seats` SELECT is authenticated-only; `screening_seat_reservations` SELECT is owner/host-only. Anonymous checkout cannot read a seat map or other users' occupancy.
- No public confirm/release/expiry SQL functions or reservation/payment-order triggers were found. Existing live-payment early-bird synchronization is separate from seat reservation finalization.
- Do not add client-only seat selection or create orphaned holds. A complete hold → payment → confirm/release/refund lifecycle is required first.

### Organization, badges, achievements and referral inventory
- No public base tables with Page/organization follower/claim, badge, achievement/milestone, plaque, referral or affiliate naming/contracts were found in the deployed public schema.
- No public Creator storefront/profile, organization Page or achievement/referral RPC contract was found.
- Existing `studio_accounts` is a Studio onboarding/verification/team foundation, not a canonical multi-type organization Page entity. Do not silently repurpose it as the full Page model.

## 4. Required backend contracts before connected product implementation

These are capability requirements, not final table names or a pre-approved DDL plan. Lovable must reconcile against existing tables/functions first and avoid duplicating existing infrastructure.

### A. Creator-owned draft/content read
- Authenticated creator-scoped read for drafts, pending review, published, rejected and archived content.
- Tenant/creator ownership enforced server-side and via RLS or an audited authenticated Edge Function.
- Read contract must expose only the fields needed by Creator dashboard/catalogue.
- Tests: own records visible; other creator records denied; anonymous reads remain published-only.

### B. Public seller identity
- Safe public seller projection for published screenings and checkout.
- Resolve seller subject to an approved individual Creator or organization Page.
- Expose only approved public display name, public handle, public logo/avatar, seller type and verified/unverified state.
- Never expose legal name, government ID, KYC/KYB documents, tax identifiers, bank details or private verification evidence.
- Tests: verified and unverified sellers, deleted/suspended seller, unpublished event, cross-tenant denial.

### C. Ticket seat lifecycle
- Safe public availability projection that reveals enabled seats and aggregate availability without exposing another user's reservation identity.
- Authenticated order-bound hold with idempotency and expiry.
- Payment-success finalization to confirmed seat, payment-failure/timeout release, refund/reversal release or policy-defined cancellation.
- Provider-agnostic integration shared by all payment adapters; do not put provider logic in the client.
- Tests: duplicate seat hold, concurrent reservation, order mismatch, payment retry, webhook replay, expiry, refund, guest/authenticated checkout and host visibility.

### D. Organization Pages
- Canonical Page ID and configurable organization type registry (Company/Studio, event organizer, Church/NGO, School, admin-configurable types).
- Stable unique handle/URL, public display identity, logo/cover, description/contact, legal seller subject, owner and audited ownership transitions.
- Parent/sub-Page relationships, follower graph, content/event ownership, membership and analytics attribution.
- Create Page, claim existing Page, request to join, transfer ownership, invite/approve/reject/revoke members.
- Team capability map over existing Studio membership roles; do not rename or rewrite stored roles blindly.
- Owner, Producer, Live Operator, Accountant and Analyst capabilities must be explicit and tested.
- Organization finance must scope to the existing ledger; no second wallet.

### E. Badge registry
- Shared badge definitions/configuration and assignments with independent Trust, Paid and Merit categories.
- Subscription and verification sources must be distinct. Paid status cannot imply identity or Page verification.
- Qualification, admin grant/revoke, expiry, public explanation and display contracts.
- One public badge read contract reused by Creator/Page storefront, event checkout, live room, chat and dashboards.

### F. Milestones and plaques
- Independent Audience, Tickets, Live and Watch tracks. A studio may earn Tickets Diamond without Live activity.
- Admin-configurable Bronze/Silver/Gold/Diamond thresholds; server-side qualification from authoritative data.
- Idempotent virtual award issuance, public gallery and share contract.
- Physical award claim, eligibility review, recipient delivery details, fulfilment tracking and delivery confirmation.
- All admin transitions attributable to authenticated actors and audit logged.

### G. Creator progression
- Creator → Affiliate → Partner state and configurable qualification rules.
- Ticket sales, followers, streaming and engagement signals must be server-calculated.
- Progress tracker, qualification history, fast-track application, admin review and commission configuration.
- Do not store hardcoded commission percentages or progression thresholds in frontend/domain logic.

### H. Fan/promoter referrals
- Eligible-user referral links and promotional codes; event-specific configurable commission rules.
- Idempotent attribution/conversion, refund reversal, fraud controls and withdrawal eligibility.
- Credit commission through existing wallet ledger/journal only. No competing referral wallet.
- Tests: self-referral, duplicate conversion, refunded ticket, chargeback, attribution expiry, cross-tenant abuse, withdrawal denial and idempotent webhook replay.

## 5. Current application source work already committed

See `docs/product/DEGAME_17_SCREEN_ROUTE_AUDIT.md` and the append-only `STATE.md` / `LEDGER.md` for exact commit SHAs and CI evidence. Recent safe work includes:
- Home Live Now lifecycle rail and truthful catalogue error/retry states.
- Cinema live filter and error/retry states.
- Event detail error/not-found separation and retry.
- Checkout shared public catalogue adapter, retry and route-state reset.
- StudioSubmit draft event/pass preview and honest partial-success handling; removal of ineffective client-side legacy price UPDATE.
- Creator dashboard/catalogue/earnings error states; dashboard balance now reuses canonical wallet_balance_by_currency.
- Studio team, earnings, screening schedule and live control-room resilience.
- Admin dashboard currency-aware gross ticket reporting, God Mode error/retry and required verification decision reasons.
- TierUpgradeCard reads commission rates from public platform settings and distinguishes provider failure from pending manual review.
- No schema changes, live data mutations or provider secrets were made in these source slices.

## 6. Lovable completion and certification checklist

1. Reconcile all 277 repository migration files with remote migration history and exact hashes. Preserve already-applied history.
2. Diagnose the guarded `create_creator_submission(jsonb)` replay mismatch at the exact predecessor boundary. Do not bypass the guard.
3. Resolve duplicate/impossible timestamps and draft migration policy; preserve the audit evidence.
4. Verify DB roles, grants, RLS/FORCE RLS, policies, constraints, indexes, triggers, SECURITY DEFINER functions, search_path and ownership.
5. Prepare additive contracts listed above only after checking for existing equivalent infrastructure.
6. Replay the full migration chain on a throwaway local Supabase/PostgreSQL database.
7. Run SQL security suites, authenticated ownership/tenant isolation tests and payment/ledger idempotency tests.
8. Verify remote canonical project read-only before any approved production deployment.
9. Obtain explicit approval before production DDL, migration application, Auth mutations, provider changes or secret changes.
10. Re-run ADR-017 T1–T5, record exact commit/environment/commands/exit codes/test IDs/SQL readbacks/runtime logs and certify only applicable passes.

**Do not mark P1–P5 connected or complete until the deployed backend contracts exist and pass this certification.**


---

## 7. Frontend-safe contracts and deferred SQL specification batch (2026-12-17)

**Source baseline:** `aa20c10e0d99de581f3ddffb7cb8fa971bb24615`  
**Policy:** These files are additive source/specification only. No historical migration was edited, no SQL was applied, no live database was mutated, and no provider or financial setting was activated.

### 7.1 Exact deferred specification files

Lovable must inspect the deployed schema and existing equivalent contracts before preparing any executable migration. The following files are deliberately stored outside `supabase/migrations/`; every SQL statement is commented and the files are non-executable design specifications:

1. `supabase/deferred_specs/001_creator_drafts_and_safe_seller_identity.sql`
   - Creator-owned draft/pending reads with ownership/RLS acceptance criteria.
   - Explicit allowlist public seller identity projection; excludes KYC/KYB, legal identity evidence, tax and banking data.
2. `supabase/deferred_specs/002_seat_reservation_lifecycle.sql`
   - Public-safe seat availability, order-bound holds, trusted payment confirmation, release, expiry, refund, idempotency and concurrency contract.
   - Preserves the distinction between guest screening-ticket IDs and canonical live-ticket IDs.
3. `supabase/deferred_specs/003_pages_badges_achievements_progression.sql`
   - Organization Pages and existing Studio role capability mapping.
   - Independent Trust/Paid/Merit badges.
   - Audience/Tickets/Live/Watch tracks and Bronze/Silver/Gold/Diamond awards.
   - Creator → Affiliate → Partner progression and fast-track review.
4. `supabase/deferred_specs/004_referral_affiliates_existing_ledger.sql`
   - Referral links, attribution, conversion, reversal, fraud and idempotency.
   - Commission posting and reversals through the existing `wallet_ledger`; no parallel wallet or balance.

### 7.2 Frontend contracts and reusable UI

- `src/domains/creator-platform/contracts.ts` defines branded IDs, typed Page/badge/progress/plaque/progression/referral/ledger contracts, Studio-role-to-capability mapping, a typed service port and an explicit unavailable default adapter.
- `src/components/creator-platform/CreatorPlatformComponents.tsx` provides Page header/sub-page switcher, BadgePill/BadgeList/BadgeExplanationPanel, four-track progress, virtual plaque gallery, progression card, referral link card and ledger-backed referral earnings list.
- Components accept typed props and render explicit empty/unavailable states. They do not seed records, invent metrics, create fake links or calculate referral balances.
- The default service adapter reports unavailable until a deployed and certified backend adapter is wired. Do not describe P1–P5 as connected based on these frontend contracts.
- Page capability mapping is an application-level translation of existing Studio roles only; it does not alter stored role records.

### 7.3 Lovable execution checklist

- [ ] Inspect all four deferred specs against the exact current DeGame production schema and existing functions before drafting executable DDL.
- [ ] Confirm the actual creator submission table, owner FK, status enum and existing public catalogue security model; add least-privilege creator-owned draft/pending reads without broadening anonymous access.
- [ ] Design and test the safe seller projection from explicit public columns only; run a sensitive-column leakage test covering KYC/KYB, legal identity, tax and banking.
- [ ] Reconcile reservation/order/ticket FK domains and payment completion/refund paths; implement trusted confirmation, release and expiry only after order/payment verification.
- [ ] Reconcile Page identity and ownership against Studio accounts, membership and identity; avoid a duplicate organization or membership registry.
- [ ] Reconcile badge definitions/assignments against any existing badge or entitlement source; prove Trust, Paid and Merit are independent.
- [ ] Implement server-calculated independent achievement tracks and idempotent plaque awards; keep physical delivery data private.
- [ ] Implement configurable Creator → Affiliate → Partner rules and fast-track review; no frontend thresholds or fixed commission values.
- [ ] Implement referral attribution/reversal with fraud controls and idempotent postings to the existing financial ledger only.
- [ ] Validate RLS/FORCE RLS, role grants, SECURITY DEFINER ownership/search_path/EXECUTE, auditability, tenant isolation, concurrency and replay safety.
- [ ] Replay the complete additive migration candidate set on a disposable local Supabase/PostgreSQL database after the historical migration chain is reconciled.
- [ ] Obtain separate explicit founder approval before any production DDL, migration application, provider activation, secret change or data mutation.
- [ ] Wire the frontend service adapter only after the deployed contracts pass certification; remove unavailable states only where live evidence supports it.
- [ ] Run authenticated E2E and ADR-017 T1–T5 against the certified deployed environment; record exact commit, environment, test IDs and evidence.

### 7.4 Frontend route acceptance still outstanding

The 17-screen route audit remains the visual/functional acceptance authority. The new reusable components do not certify route parity. Lovable/frontend follow-up must still verify all 17 destinations at representative mobile and desktop viewports against `docs/product/DEGAME_17_SCREEN_REFERENCE_BENCHMARK.md`, including loading, empty, unavailable, denied, error, pending and offline states. Routes that depend on missing backend contracts must disable the dependent action and explain the blocker rather than display sample data.

**Disposition:** Frontend contracts and deferred backend specifications are prepared. Backend schema, production connection, authenticated workflows and visual route parity remain pending certification.

## 8. P0 creator-owned content read policy — applied 2026-12-17

- Repository migration: `supabase/migrations/20261217004859_creator_owned_content_lifecycle_reads.sql`.
- Applied Supabase migration version: `20261217004859` (`creator_owned_content_lifecycle_reads`) on project `dxijsbbdtwtbwdaajiyn`.
- Policy: `Approved creators can view their own content lifecycle`, SELECT for `authenticated` only, constrained by `content.creator_id = auth.uid()` and `is_approved_creator(auth.uid())`.
- The existing anonymous/authenticated public catalogue policy remains published-only; no write, admin, tenant or public grants were changed.
- SQL regression assertion: `supabase/tests/phase2_creator_owned_content_reads.sql`.
- Read-only live verification confirmed both the new owner-scoped policy and the existing published-only policy coexist, and RLS remains enabled on `public.content`.
- No content rows or user data were changed. No historical migration was edited.
- The Supabase migration tool assigned version `20261217004859`; the repository filename is aligned to that exact version to prevent migration-ledger drift.

This closes only the creator-owned content SELECT slice of P0. Public seller identity, seat payment confirmation/release/refund wiring, full 17-screen acceptance and all P1–P7 work remain open.
