# Creator / Studio Permission Matrix

**Status:** Initial server-side team-administration matrix implemented; full Creator lifecycle authorization remains in progress.
**Updated:** 2026-12-16
**Scope:** Existing Creator/Studio identity, approval and team membership. This document does not define a new Page membership or identity model.

## Authority and invariants

- The authenticated Supabase user is resolved from the bearer token before privileged service-role operations.
- The Studio account owner is the account's `studio_accounts.user_id` and/or the active OWNER membership.
- Active ADMIN membership can administer ordinary team roles, but cannot grant, demote, or revoke administrator access.
- Only the Studio owner may issue administrator invitations, revoke administrator invitations, grant ADMIN, change an ADMIN role, or revoke an ADMIN membership.
- OWNER membership is immutable through the team mutation actions.
- Invitations must be accepted by the invited email/account and remain unexpired, unused and unrevoked.
- Studio team changes are performed by the existing `creator-onboarding` Edge Function and recorded in the existing audit log.
- Creator/Studio entry remains approval-gated by the existing creator role and `get_my_studio_account()` status check.

## Implemented action matrix

| Action | Studio owner | Studio ADMIN | Other member | Unaffiliated user |
|---|---|---|---|---|
| List team | Allow | Allow | Deny | Deny |
| Invite ordinary roles | Allow | Allow | Deny | Deny |
| Invite ADMIN | Allow | Deny | Deny | Deny |
| Revoke ordinary pending invitation | Allow | Allow | Deny | Deny |
| Revoke ADMIN pending invitation | Allow | Deny | Deny | Deny |
| Change ordinary member role | Allow | Allow | Deny | Deny |
| Grant ADMIN | Allow | Deny | Deny | Deny |
| Change or revoke ADMIN | Allow | Deny | Deny | Deny |
| Change or revoke OWNER | Deny | Deny | Deny | Deny |
| Accept/reject invitation | Invitee identity and invitation token/ID checks; no Studio admin role required | | | |

## Code and tests

- Shared pure policy: `supabase/functions/_shared/creator-team-permissions.ts`
- Policy tests: `supabase/functions/_shared/creator-team-permissions.test.ts`
- Enforcement: `supabase/functions/creator-onboarding/index.ts`
- Implementation commits:
  - `a890a1125fa7fc23cf2e7da35d6d3509649abdf2` — initial server-side privilege restrictions.
  - `4b238758b5c4d3a660073744d94d975497e7ade6` — include invitation role in revoke authorization lookup.
  - `be567ec5055fb7cc4799771cec53986a0eca82af` and `38112ae4e5683ff65c274293b67113c9f179fd49` — shared policy and focused Deno tests.
  - `bc4d08c772b606e4b4255a5db885b7c8391a093a` — wire the shared policy into the Edge Function.

## Explicitly not certified yet

- Deno policy tests are committed but have not been observed running.
- No authenticated E2E with owner, ADMIN, ordinary member, unaffiliated user, or revoked member has been run.
- Read/query permissions for each Studio feature (Create, publishing, finance, analytics, broadcast, moderation and profile) still need an action-level audit.
- Team role assignment is not yet mapped to feature entitlements. Do not infer that a role label automatically grants access to every corresponding screen.
- Creator application submission, review, approval, denial, appeal, payout readiness and Studio revocation still require full lifecycle E2E.
- Page entity ownership, Page KYB and legal seller rules remain separate pending canonical Page design.