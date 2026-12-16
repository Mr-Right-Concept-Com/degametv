# DeGame Organization Page — Canonical Contract

**Status:** Contract specification only; not yet a live database or API contract.  
**Date:** 2026-12-16  
**Implementation branch:** `main`  
**Rule:** Do not deploy schema changes or make the client depend on these proposed objects until Lovable completes the deferred migration reconciliation and the contracts are reviewed against the live schema.

## 1. Product boundary

An Organization Page is a public-facing identity and operating scope for a company/studio, event organizer, church/NGO, school, or a platform-configured organization type.

It is not a new user account, authentication principal, creator account, wallet, or payment provider. The authenticated individual remains the actor. A Page is an organization-owned resource linked to existing Studio/creator identity, verification, team, catalogue, ticketing, ledger, payout, provider, and admin systems.

The existing `/studio/page` route is an authenticated Organization Workspace shell. It currently reads the existing `creator-onboarding:list_my_studios` and `list_team` contracts and links to canonical Studio profile, team, catalogue, and earnings routes. It is not yet a public Page storefront and must not be represented as one.

## 2. Canonical data model proposal

The final schema must be reconciled against the actual live schema before naming or applying migrations. The following are logical entities, not migration-ready SQL:

- **Organization Page**: immutable id, normalized unique handle, display name, organization type, owner principal, optional linked Studio account, description, logo/cover asset references, contact/public links, publication state, verification state, created/updated timestamps.
- **Page membership**: Page id, user id, role, invited-by, invitation state, accepted/revoked timestamps, audit metadata. Enforce one active membership per Page/user and prevent removal or demotion of the final owner.
- **Page relationship**: parent Page and child Page ids, relationship type, created-by, state. Enforce no cycles and no cross-tenant leakage.
- **Page follow**: Page id, user id, state and timestamps. Unique active follow per Page/user; counts are derived, never client supplied.
- **Page ownership claim/transfer**: Page id, claimant/current owner, claim/transfer type, evidence references, state, reviewer, reason, timestamps, immutable audit history.
- **Page public profile projection**: server-derived public-safe data only. Never expose legal identity, private verification evidence, bank data, invitation tokens, or internal role data.

A Page may link to an existing Studio account. That link must not duplicate creator verification, Studio membership, catalogue ownership, or financial records. Existing account and Page ownership must have explicit, auditable semantics.

## 3. Role model

The public product role names are a capability vocabulary, not assumptions about existing database enum values:

| Page role | Intended capabilities |
|---|---|
| Owner | Full Page control, ownership claims/transfers, role grants, settings, finance and publication |
| Producer | Page content, films, events, screening and production workflows |
| Live Operator | Broadcast setup, live operations and permitted moderation |
| Accountant | Financial read access, reconciliations and payout preparation; no payment-provider secret access |
| Analyst | Read-only Page analytics |

The current Studio backend uses a different role set (`OWNER`, `ADMIN`, `PRODUCER`, `BROADCASTER`, `FINANCE_VIEWER`, `MODERATOR`). Do not silently equate these roles. Introduce an explicit server-side capability mapping only after authorization review. Existing Studio team endpoints remain authoritative for existing Studio accounts.

Every mutation must derive the actor from the authenticated session, enforce Page-scoped authorization server-side, and append an audit record. Hiding a control in the browser is not authorization.

## 4. Required service operations

These operation names describe the intended API contract; they are not currently deployed endpoints.

### Page lifecycle
- `page.create`: create a Page for an authenticated eligible actor, validate organization type and handle uniqueness, bind an existing Studio account only when authorized.
- `page.update_profile`: update public profile fields and asset references with server validation.
- `page.publish` / `page.unpublish`: enforce readiness, policy and verification requirements.
- `page.resolve_public`: resolve a normalized handle to a public-safe projection and published catalogue.
- `page.list_mine`: return Pages the authenticated actor owns or has active membership in.

### Claim, join and ownership
- `page.claim.submit`: submit a claim with evidence references; no direct owner overwrite.
- `page.claim.review`: admin-only, audited approve/reject with reason and evidence access controls.
- `page.join.request`, `page.join.review`: optional moderated join workflow.
- `page.invite.create`, `page.invite.accept`, `page.invite.revoke`: secure, expiring, single-use invitations bound to recipient identity.
- `page.membership.role_change`, `page.membership.revoke`: enforce owner protection and role capability rules.
- `page.ownership.transfer.request`, `page.ownership.transfer.accept`: two-party confirmation or admin-governed recovery; never a direct client update.

### Connected capabilities
- Storefront catalogue/events: read from canonical content and screening records with explicit Page ownership linkage.
- Verification and trust badges: consume existing verification outcomes; paid entitlements remain independent.
- Earnings and referrals: post immutable entries to the existing ledger and payout workflow. No Page wallet or mutable balance.
- Analytics and follower counts: derive from trusted event sources; do not accept browser-submitted totals.
- Storage and media: use existing storage capability adapters and validate asset ownership.
- Notifications: use the existing messaging capability registry.
- All external providers resolve through existing provider/capability registries. No provider names, credentials, thresholds, or commission percentages in Page domain logic.

## 5. Security invariants

1. Every Page-scoped read/write is tenant- and Page-scoped; enforce RLS and server authorization together.
2. Public resolution returns only published, public-safe fields.
3. Ownership, membership, verification, and finance are separate authorities.
4. A Page cannot self-award verification, paid status, badges, milestones, earnings, or fulfilment.
5. Claim/transfer evidence is private and access logged.
6. The final owner cannot be removed, demoted, or transferred without a valid audited transfer/recovery flow.
7. No browser-provided owner id, user id, ledger balance, follower count, ticket count, commission rate, or qualification threshold is authoritative.
8. Reuse existing auth, Studio, verification, ticketing, ledger, payouts, provider registry, storage, messaging and admin systems.
9. No live database mutation is authorized by this document.

## 6. Client implementation acceptance

The current workspace must remain truthful while the backend is deferred:

- Show only Studio accounts and memberships returned by existing authenticated endpoints.
- Display team counts only when the existing owner/admin-authorized team endpoint succeeds; do not display a false zero to non-admin members or on request failure.
- Keep public handle/storefront, followers, Sub-Pages, claims, transfers and Page-specific finance disabled until their server contracts exist.
- Use existing Studio profile/team/catalogue/earnings screens for capabilities already supported.
- Never fabricate verification, metrics, badges, milestone awards, referral earnings, payouts, or plaque delivery.

## 7. Verification and release gates

Required before calling Organization Pages complete:

- Migration reconciliation against live database and generated types.
- RLS and authorization tests for anonymous, unrelated user, Page member, each role, owner, platform admin, revoked member, and expired/replayed invitation.
- Authenticated lifecycle E2E for create, edit, publish, handle resolution, claim, join, invite, accept, reject, revoke, role change, ownership transfer and recovery.
- Public storefront tests for unpublished/removed Pages, handle collision/normalization, safe-field projection, linked content/events and responsive states.
- Ledger tests proving Page earnings/referrals use the existing ledger and refund reversals.
- Accessibility and visual regression against the original mobile/desktop benchmark references.
- No production deployment until the separate launch approval gate is satisfied.

## 8. Current implementation checkpoint

- Implemented: protected `/studio/page` workspace shell, existing Studio account discovery, account switching, verification state, authorized team summary, canonical links, explicit capability availability panel.
- Implemented: truthful team-access state when the owner/admin-only team endpoint is unavailable; non-admin members see their role instead of a misleading zero member count.
- Added: Playwright coverage for anonymous route protection and an authenticated approved-creator workspace flow (the authenticated test requires dedicated E2E credentials).
- Not implemented: canonical Page records, public handle/storefront, claim/join/ownership transfer, Page-specific roles, Sub-Pages, followers, Page badges, Page milestones, Page financial scope.
- Implemented follow-up hardening: team endpoint failures are now shown as an unavailable state (not a false zero); member roles are shown to non-admin users; the workspace source's malformed escaped newline was corrected.\n- Added Playwright checks for anonymous redirect to `/auth` and an approved creator opening the workspace; authenticated coverage is skipped unless dedicated creator E2E credentials are configured.\n- CI on the latest workspace patch is still running for Edge Function types, local migration/security tests, lint/typecheck/build/accessibility/E2E. The separate migration-control job fails before its test step because the CI OIDC/control environment variables are unavailable in the workflow runtime.\n- Not yet verified: green CI, authenticated browser execution, public Page lifecycle, or live database compatibility.
- CI blockers already observed on the previous checkpoint: migration replay fails because the `create_creator_submission` function body does not match the migration's expected metadata fragment; certification also lacks `DEGAME_CI_CONTROL_URL`, `DEGAME_CI_CONTROL_PUBLISHABLE_KEY`, and `DEGAME_CI_OIDC_AUDIENCE`. These are separate from the Page workspace changes and must be fixed before a green release gate.
