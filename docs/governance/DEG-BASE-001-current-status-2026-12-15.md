# DEG-BASE-001 — Current execution status (15 December 2026)

## Repository governance
- All source changes have been committed directly to `main`.
- No GitHub branches or pull requests were created.
- Historical migration files remain immutable.
- No new production schema migration was applied and no new Edge Function was deployed during this work.

## DeGame branding and identity
- Public product identity is runtime-configurable; legacy DeGameTV values normalize to DeGame only at compatibility boundaries.
- Platform admins have a UUID-capability-backed brand profile CRUD UI proposal/wiring: list, create, update and delete with audit reasons, optimistic versions and default-profile deletion protection.
- Only `platform_admin` and `super_admin` receive the platform branding capabilities; tenant/licensee admins do not.
- Public brand profiles can be selected by configured custom/control/release hostname, with `platform.default` as fallback.
- Navbar, footer, authentication, contact, metadata, favicon, social share metadata and ticket confirmation email use the selected runtime brand.
- The PWA manifest is served through a dynamic Vercel API route backed by a replaceable public-branding adapter. Name, theme colors and PWA icon are read on request; the static manifest is neutral fallback.
- The brand SQL migration and admin Edge Function are source-prepared only. Production CRUD is not active until migration rehearsal, schema application and function deployment.
- Installed PWAs may refresh cached manifest details on their browser's next manifest update check; this has not been browser-tested against production.

## Admin-managed CI/E2E test environment
- Added `/admin/settings/verification` for the platform administrator to configure a disposable Supabase test API URL, publishable test key, Postgres URL, creator/admin test accounts, identity fixture UUID and optional provider/storefront fixtures.
- Secret values are stored through replaceable `platform_secret_adapter_*` functions. Supabase Vault is the current adapter; the table stores adapter-tagged opaque references only.
- The CI delivery Edge Function verifies GitHub OIDC issuer/signature, repository, ref, exact workflow ref and configured audience before returning values.
- Quality Gate and Phase 2 Certification fetch values at job start; the frontend does not need rebuilding when credentials rotate. No placeholder key or direct long-lived DB secret fallback remains.
- One-time non-secret GitHub repository variables still need to be set: `DEGAME_CI_CONTROL_URL`, `DEGAME_CI_CONTROL_PUBLISHABLE_KEY`, and `DEGAME_CI_OIDC_AUDIENCE` (must match Platform Admin configuration).
- Both CI Edge Functions and the schema proposal are not deployed/applied. CI cannot be considered operational yet.

## Database and provider baseline
- Migration inventory remains 274 local files vs 272 remote records, with 26 same-name SQL content mismatches, 3 local-only and 3 remote-only records.
- Semantic/effect-level reconciliation of all mismatches is outstanding; historical migrations must not be rewritten and `db push --include-all` must not be used.
- DB-ADAPTER-003 remains proposal-only. Live catalog checks confirm five exact legacy routine signatures and two provider-specific constraints on the legacy config tables.
- Three payment test Vault refs and one email test Vault ref remain part of the retirement mapping. The Paystack generic test reference matches; Flutterwave/Stripe/email generic bindings must be created disabled while preserving opaque refs. No provider is activated.
- Legacy tenant `payment_gateways` records are intended for private archive, not deletion.
- The live checkout v3 proposal adds an independent healthy-binding check; this still needs disposable rehearsal.

## Disposable environment blocker
- The requested connected DeGame Supabase organization is `htedyycgxdfxgnqflofb`.
- New project creation was rejected because the organization is at its active free-project limit.
- Supabase Branch is the available disposable path; the quoted compute cost is `$0.01344/hour`. No branch was created pending explicit cost approval. This would be a Supabase database branch, not a GitHub branch.
- Production has not been used as a disposable test target.

## Required completion sequence
1. Approve/decline the quoted Supabase branch cost.
2. Create the disposable database branch in the connected DeGame organization.
3. Reconcile the 26 content mismatches and the local-/remote-only migration effects against the actual schema.
4. Rehearse DEG-BRAND-002, DEG-CI-ENV-001 and DB-ADAPTER-003; resolve any dependency or Vault-reference issues.
5. Generate timestamped forward-only migrations and regenerate Supabase types.
6. Apply approved schema changes, deploy the admin/CI/branding functions and verify the PWA manifest endpoint.
7. Set the three non-secret GitHub variables, configure the disposable test environment in Platform Admin and run database, authenticated E2E, security, accessibility, typecheck and production build gates.
8. Only after all exact-commit gates pass, consider separately approved production rollout.

**Overall status: IN_PROGRESS.** No production database retirement or full authenticated E2E completion is claimed.


## Follow-up source work
- Completed the platform brand profile UI for list/create/update/delete, including generated UUID display, audit reason, optimistic versioning, and delete confirmation. Public profile routing now selects by configured custom/control/release hostname.
- Added the runtime PWA manifest endpoint `/api/manifest` and a replaceable public-branding adapter. Admin-configured platform name, theme/background colors and PWA icon are served at request time; metadata, canonical host, favicon, Apple touch icon and social share image update from runtime branding.
- Added a generic secret-storage adapter envelope to the CI environment SQL proposal. The current adapter implementation is Supabase Vault; admin UI and CI do not handle Vault UUID internals.
- Quality Gate and Phase 2 run static migration, provider, brand and wiring checks before attempting to fetch CI credentials, so those checks are not blocked by the missing test environment.
- These are source-only changes. No schema proposal has been applied, no Edge Function deployed, no disposable database branch created, and no successful exact-commit Actions/build result has been observed.
