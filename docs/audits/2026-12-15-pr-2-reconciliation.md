# PR #2 Reconciliation — Creator OS Event Commerce

**Date:** 2026-12-15  
**Repository:** `Mr-Right-Concept-Com/degametv`  
**Target:** `main`  
**PR:** #2 — Implement Creator OS scheduled events, private screenings and fan commerce  
**PR head:** `7a001b0e12d8d4e5cb74257db00b739c1c1a9f51`  
**Main at review:** `a2715e0ccb5ea298f8d70407726b8034eefae261`  
**Merge base:** `dde28fcd8c05974e819a98e3dca1596082c3a8c5`

## Decision

**Do not merge PR #2. Close it as a superseded legacy implementation after recording the feature dispositions below.** The PR is 144 commits ahead and 1,117 commits behind current main, diverged, draft and reported non-mergeable. Its head is based on an old main snapshot. A wholesale merge or cherry-pick would replay stale code and migrations over a much newer application.

This is a reconciliation/closure record, not a claim that every candidate feature in the PR is implemented or production-verified. Unique useful requirements are retained in the canonical execution queue below.

## File-level disposition

The PR contains 55 changed paths: 27 paths already exist on current main and 28 paths are absent from current main.

### A. Existing paths — retain current main versions; do not overwrite

The following 27 paths exist on current main. Their current implementations have continued evolving since the PR's merge base. The PR versions are not copied over them.

**Frontend (15):**
- `src/App.tsx`
- `src/integrations/supabase/types.ts`
- `src/pages/BuyTicket.tsx`
- `src/pages/Cinema.tsx`
- `src/pages/ContentLanding.tsx`
- `src/pages/LiveWatch.tsx`
- `src/pages/MovieLanding.tsx`
- `src/pages/MyTickets.tsx`
- `src/pages/WatchMovie.tsx`
- `src/pages/admin/Payouts.tsx`
- `src/pages/studio/StudioEarnings.tsx`
- `src/pages/studio/StudioLive.tsx`
- `src/pages/studio/StudioScreenings.tsx`
- `src/pages/studio/StudioSubmit.tsx`
- `supabase/config.toml`

**Backend functions (12):**
- `supabase/functions/dispatch-event-notifications/index.ts`
- `supabase/functions/get-playback-url/index.ts`
- `supabase/functions/manage-event/index.ts`
- `supabase/functions/media-provider-control/index.ts`
- `supabase/functions/payment-status/index.ts`
- `supabase/functions/payment-webhook/index.ts`
- `supabase/functions/process-event-contribution/index.ts`
- `supabase/functions/process-live-payment/index.ts`
- `supabase/functions/process-payment/index.ts`
- `supabase/functions/process-refund/index.ts`
- `supabase/functions/record-watch-heartbeat/index.ts`
- `supabase/functions/validate-watch-code/index.ts`

**Important:** Path existence does not mean every PR hunk was accepted or every capability is complete. Main's canonical versions remain authoritative. Any still-missing behavior must be implemented later as a focused change against current contracts, not by copying the old file wholesale.

### B. Absent paths — do not import as a batch

**New workflows (2):**
- `.github/workflows/event-notifications.yml`
- `.github/workflows/supabase-deploy.yml`

Disposition: do not add either workflow as written. The deploy workflow can run `supabase db push --include-all` and deploy every Edge Function in one operation, uses an unpinned `latest` CLI, and has no migration reconciliation guard. That is incompatible with the known migration-history drift and production approval gates. The scheduled notification workflow is also not accepted without reviewing the current worker's authentication, scheduling ownership, retry/lease behavior and operational alerting.

**New frontend components/routes (3):**
- `src/components/studio/EventInvitationsDialog.tsx`
- `src/components/video/LiveGiftFeed.tsx`
- `src/pages/InviteLanding.tsx`

Disposition:
- The current Studio already has `EventInvitations`, `EventLifecycleControls` and `EventCommerceSettings` components, and the current application already has `/event-invite/accept` and `/invited/:screeningId` invitation routes. The PR's token route/dialog must not create a parallel invitation system. Keep the candidate UX requirements (private email-bound link, role/category, expiry, revoke, claim idempotency) for reconciliation against the canonical invitation contract.
- Current content/movie/live pages already mount `EventContribution` and `EventContributionFeed`; LiveWatch also uses `LiveGiftOverlay`. The PR's separate `LiveGiftFeed` is not imported because it would duplicate the existing contribution/gift display surface. Verify live feed coverage under the community/commerce queue rather than adding a second feed.

**New backend functions (2):**
- `supabase/functions/confirm-event-delivery/index.ts`
- `supabase/functions/manage-event-invitations/index.ts`

Disposition: not copied. Delivery verification and invitation management require inspection of current event lifecycle, notification, audit and entitlement contracts. In particular, platform-only delivery proof must be bound to actual media/event state and must not be a client-asserted success. Invitation actions must reuse existing invitation objects and acceptance/revocation flows.

**New SQL migrations (20):**
- `20261119100000_atomic_event_sales_capacity_and_private_checkout.sql`
- `20261119100500_global_live_order_currency_and_guest_checkout.sql`
- `20261119101000_sync_cinema_orders_to_event_inventory.sql`
- `20261119102000_event_earning_holds_and_wallet_linkage.sql`
- `20261119103000_verified_fan_gift_feed.sql`
- `20261119104000_support_content_level_fan_contributions.sql`
- `20261119105000_durable_event_notification_outbox.sql`
- `20261119106000_automatic_event_settlement_eligibility.sql`
- `20261119107000_add_fan_contributions_to_creator_wallet.sql`
- `20261119108000_event_status_notification_triggers.sql`
- `20261119109000_notification_worker_lease_recovery.sql`
- `20261119110000_complimentary_private_invitation_access.sql`
- `20261119111000_revoke_complimentary_screening_tickets.sql`
- `20261119112000_validate_ticket_reservations_before_fulfillment.sql`
- `20261119114000_ensure_scheduled_live_stream_for_advance_sales.sql`
- `20261119116000_preserve_advance_ticket_access_windows.sql`
- `20261119117000_extend_event_checkout_reservation_window.sql`
- `20261119118000_screening_ticket_playback_session_limits.sql`
- `20261119119000_admin_event_settlement_read_access.sql`
- `20261119120000_lock_event_base_currency_after_checkout.sql`

Disposition: none copied or applied. The repo has 274 local migration files versus 272 remote records, duplicate local timestamp prefixes and non-one-to-one filename/version history. The PR's migrations create/alter event reservation, settlement, contributions, notifications, invitations, ticket validity, playback sessions and currency-lock objects. These may overlap current schema or other applied migrations. They require exact SQL comparison against current main and remote schema, object/policy/function dependency review, version mapping and a safe migration plan before any new migration is authored. **No `db push`, migration repair, remote DDL or migration-history rewrite is authorized by this reconciliation.**

**New E2E test (1):**
- `tests/e2e/event-commerce.spec.ts`

Disposition: test scenarios retained as acceptance requirements, not copied verbatim. The test references disposable users, a private invitation token and content fixture; its environment, route names and current canonical flows must be revalidated before adapting it to current tests.

## Feature-level reconciliation and retained backlog

| PR capability | Current-main evidence / disposition | Canonical next action |
|---|---|---|
| Creator scheduled-event configuration, presales, early-bird pricing/capacity, timezone and visibility | Current `StudioScreenings`, `StudioSubmit`, `EventCommerceSettings` and `manage-event` already expose event commerce configuration. Do not overwrite. Full DB invariant and E2E coverage remain unproven. | `DEG-COMMERCE-001` / `DEG-CREATOR-001`: inspect exact fields/RPCs and verify sale windows, early-bird capacity, timezone and visibility end-to-end. |
| Atomic reservations, capacity enforcement, private checkout tokens and fulfillment guards | PR adds  reservation tables/RPC guards; these migration files are absent on main. No evidence here proves equivalent atomic reservation invariants already exist. | Add a dedicated commerce sub-slice only after migration/schema reconciliation; lock inventory and make checkout/fulfillment idempotent. |
| Scheduled canonical live stream before encoder provisioning | Current `media-provider-control` and Studio live management exist; PR proposes a new scheduled-stream reconciliation migration. | `DEG-LIVE-001`: verify one canonical stream per screening and idempotent encoder provisioning. |
| Private screening invitations, complimentary passes, email-bound claims, expiry and revocation | Current invitation components/routes and `event_access_invites` exist. PR's alternate function, token route and migrations are absent. | `DEG-IDENTITY-001` / `DEG-COMMERCE-001`: reconcile one invitation table/contract, claim-once behavior, email verification, inventory consumption and revocation across ticket/playback entitlements. |
| Creator tips/gifts and contribution checkout | Main already has `process-event-contribution`, `EventContribution`, `EventContributionFeed`, `LiveGiftOverlay`, and creator earnings reads. PR versions are not copied. | `DEG-COMMERCE-001` / `DEG-COMMUNITY-001`: prove idempotent payment verification, canonical ledger linkage, contribution visibility and no entitlement side effect. |
| Creator earnings, settlement holds, payout/refund controls | Current Studio earnings and Admin payouts pages exist; exact PR additions to hold/delivery semantics are not proven equivalent. | `DEG-COMMERCE-001`: inspect one canonical financial journal, holds, delivery evidence, refund and payout state transitions; no duplicate ledger or manual paid status. |
| Delivery verification before settlement release | PR adds a server function and DB guards; no equivalent confirmed by the path-level review. | Retain as a commerce hardening requirement; delivery evidence must be server-derived from event/media lifecycle. |
| Notification outbox, lifecycle triggers, worker leases and reminders | Main already has `dispatch-event-notifications`; PR adds 4 migrations and a cron workflow. Existing function alone does not prove outbox/lease semantics. | `DEG-OPS-001` / `DEG-CREATOR-001`: inspect current notification tables, dispatcher, cron ownership, leases, retry/dead-letter and audit before deciding the smallest missing slice. |
| Advance-ticket validity, replay windows, session limits, geo checks and HLS playback | Main already has separate VOD/live playback authorization and `get-playback-url`; PR adds new ticket-session schema and modifies validation/heartbeat. Do not replace existing contracts. | `DEG-PLAYBACK-001`: compare actual authorization RPCs and session tables; test concurrent sessions, revocation, expiry, territory and replay windows. |
| E2E scheduled event, creator support and invitation claim | PR adds four credential-dependent scenarios. | Adapt into current Playwright fixtures after canonical routes/contracts are settled; run with disposable authenticated users and test DB. |
| Deployment automation | PR's all-migrations/all-functions workflow is unsafe for current repository state. | Design a guarded, pinned, environment-protected deployment workflow only after migration reconciliation and explicit release approval. |

## Verification and safety outcome

- PR metadata: open, draft, `mergeable=false`, 144 commits, 55 changed files.
- Compare: `main` is 1,117 commits ahead of the PR merge base; PR head is 144 commits ahead of its merge base. The branches have diverged.
- Current main contains the listed 27 changed file paths, with newer main versions. The 28 absent paths are not silently imported.
- Existing main CI certification cited in governance is from earlier code commit `60d573cfb4f7aaeb304f6913c460a3d9ba3576bd`; it is not verification of the PR head or latest main.
- No PR code, migrations, production DB changes, provider activation, secret changes or deployments were performed as part of this review.
- T1/T2 for PR-specific features: **NOT VERIFIED**. No claim is made that all PR features are already implemented.
- Closure means the stale PR is retired as an integration vehicle; the retained capability requirements remain in the canonical queue and must be implemented/verified on main where still missing.

## Final disposition

Close PR #2 without merging. Preserve the head branch as historical evidence; do not delete it or use it for further work. Continue exclusively on current `main`, in small verified slices, under the Master Prompt's single-file commit discipline and production safety gates.


## Clarification after connected database migration inspection — 2026-12-15

The statement that the 20 PR migration files were not imported/applied refers to those exact PR branch file bodies and filenames. It must **not** be read as meaning that the connected database lacks all of those capabilities. The current connected DB has evolved mainline equivalents for several PR capabilities, including `event_early_bird_reservations`, `event_notification_outbox`, `event_settlement_holds`, `event_contributions`, settlement/delivery functions and playback-session controls. Current main migration names include `20261120005608_atomic_early_bird_capacity_reservations`, `20261120010000_event_notification_outbox_worker_claim`, `20261120010320_event_contribution_payment_and_settlement` and `20261120020218_unify_screening_playback_concurrency_limits`. The detailed baseline comparison is in `docs/audits/2026-12-15-degame-baseline-audit.md` and the current provider/migration reconciliation is in `docs/audits/2026-12-15-provider-migration-reconciliation.md`.

No PR-specific migration file was copied into main or applied as part of PR closure. The presence of an evolved equivalent in the remote schema is evidence to reuse, not permission to replay the old PR migration. Remaining differences (general capacity reservation, lease timestamp/heartbeat, lifecycle notification coverage, legacy ticket revocation and dedicated E2E) remain explicit verification gaps.
