# Admin-managed verification environment

## Objective

Database and authenticated E2E credentials are managed by platform administrators at runtime. They are not committed to the repository, embedded in the frontend bundle, or copied into long-lived GitHub Actions secrets. Rotating a test database URL, publishable key, test user password, identity fixture or provider webhook secret takes effect on the next workflow run without rebuilding the web application.

## Components

- Admin route: `/admin/settings/verification`.
- Admin API: `admin-test-environment`, authenticated with a normal DeGame platform-admin session.
- Storage: Supabase Vault encrypted secrets. The public application table stores only Vault UUID references.
- CI delivery: `ci-test-environment`, which verifies a short-lived GitHub Actions OIDC token against GitHub's published JWKS, issuer, configured audience, repository, ref and exact workflow ref.
- CI consumer: Quality Gate fetches values at job start, masks them in logs, writes them to the ephemeral runner environment, and discards them when the runner exits.

## One-time GitHub repository variables

Set these non-secret variables under repository Settings → Secrets and variables → Actions → Variables:

- `DEGAME_CI_CONTROL_URL`: HTTPS URL of the control project's `ci-test-environment` Edge Function.
- `DEGAME_CI_CONTROL_PUBLISHABLE_KEY`: public publishable key of the control project. Never use a service-role/secret key.
- `DEGAME_CI_OIDC_AUDIENCE`: exact same value configured in the admin form (initial suggestion: `degame-ci`).

These are bootstrap routing values only. The test database URL, target project's publishable key, E2E credentials, fixture UUID and optional provider lifecycle test credentials are entered in the admin console and stored in Vault. No long-lived GitHub personal access token or CI bootstrap secret is required.

## Admin configuration

The platform administrator supplies:

1. Environment name.
2. Exact repository owner/name.
3. Exact Git ref, for example `refs/heads/main`.
4. Exact workflow identity from GitHub OIDC, for example `owner/repository/.github/workflows/quality-gate.yml@refs/heads/main`.
5. OIDC audience matching the repository variable.
6. Disposable test project's HTTPS API URL.
7. Test project's publishable key.
8. Dedicated disposable Postgres connection URL.
9. Dedicated creator and platform-admin test account email/passwords.
10. A disposable identity-verification fixture UUID.
11. Optional provider lifecycle test reference and webhook secret.

Blank secret fields retain the existing Vault secret. Newly entered values rotate the existing secret reference in place. The API never returns secret values to the browser. Audit rows contain only configuration metadata and the names of configured secret fields.

## Safety properties

- The test target API URL must not be the control project's API URL.
- The Postgres URL must not point back to the control project.
- The CI endpoint releases secrets only to a GitHub-signed OIDC token whose repository, ref, workflow ref and audience all match the active admin configuration.
- The endpoint returns only the values needed by the configured workflow, uses no-store response headers and does not log credential material.
- Database credentials, passwords and webhook secrets are single-line values to prevent GitHub environment-file injection.
- Missing mandatory values fail closed; no fake credentials or production fallbacks are silently substituted.
- No secrets are written to the frontend bundle, repo source, migration files, application audit payloads or GitHub logs.

## Deployment order

1. Reconcile historical migration effects without rewriting old migration files.
2. Create and review timestamped migrations from DEG-BRAND-002 and DEG-CI-ENV-001.
3. Rehearse those migrations and DB-ADAPTER-003 on a disposable Supabase branch/project.
4. Run the security SQL acceptance tests and CI Edge Function checks.
5. Apply the approved schema migration to production.
6. Deploy `admin-test-environment` and `ci-test-environment` to the control project.
7. Set the three non-secret GitHub repository variables.
8. Enter the disposable test target and dedicated E2E fixtures in Platform Admin.
9. Trigger Quality Gate and verify that the exact workflow can fetch the secrets and execute database plus authenticated E2E tests.

The two new Edge Functions must not be deployed before their schema and Vault RPCs exist. The CI OIDC function is intentionally configured with gateway JWT verification disabled because it validates GitHub's OIDC signature and claims itself; it must never be changed into an unauthenticated secret endpoint.

## Current deployment blocker

The connected organization `htedyycgxdfxgnqflofb` currently has two active free projects, which is its active-project limit. Creating another project was rejected. A Supabase development branch is available as the safe alternative, but its current quoted compute cost is **$0.01344/hour** and requires explicit cost approval before creation. Production has not been used as the test target.


## Replaceable secret-storage adapter

The test environment record stores each secret reference as an adapter envelope (`adapter_key` plus opaque `reference_id`). The current SQL adapter implementation is `platform_secret_adapter_store`, `platform_secret_adapter_update` and `platform_secret_adapter_resolve`, backed by Supabase Vault. The admin UI and CI workflow do not know the Vault schema or credential reference format. Replacing Vault requires implementing the same SQL adapter contract for the selected secret manager and changing the adapter implementation, not changing the UI or workflow contract.
