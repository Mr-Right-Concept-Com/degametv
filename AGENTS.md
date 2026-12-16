- Ticket prices are computed in the process-payment function from screening data and platform_settings; never trust client amounts (prevents price tampering).
- Commission, escrow, add-on and stream rules live in platform_settings rows, not code (admin-configurable without rebuilds).
- Provider integrations must sit behind secure server-side adapters so providers can be switched without fragmenting the shared viewer, Studio, or admin journeys.


## Mandatory autonomous execution contract

Before making changes, read `docs/MASTER_PROMPT.md` in full, then `docs/governance/CONTROL_INDEX.md` and every product-specific governance document it links. The Master Prompt is mandatory for every AI coding agent. Execute its preflight, queue/refill, implementation, T1/T2 verification, single-file-per-commit discipline, and end-of-run STATE/QUEUE/LEDGER/NAV_MAP updates. Do not stop at an audit when buildable product work exists. A zero-product-slice run is a failure and must state its exact cause. Preserve all existing product-specific instructions in this file; this section supplements rather than replaces them.


## FOUNDER-MANDATED VERIFICATION CONSTITUTION — ADR-017 (MANDATORY UNTIL DEGAMe LAUNCH)

Before and after **every implementation slice**, follow accepted ADR-017 in `docs/governance/ADR_REGISTER.md` and the full `docs/governance/VERIFICATION_PROTOCOL.md`. This rule is non-optional for every human or AI contributor, coding agent, automation, and release operator, and remains in force until the founder explicitly declares DeGame launched and supersedes this rule in a new accepted ADR.

Do not start the next slice until the current slice has an evidence-backed verification disposition. Apply the complete independent T1–T5 + PostgreSQL (PG) protocol: exact source/commit read-back; static/release checks; direct database/schema/migration/RLS/grant/behaviour checks where applicable; functional/authenticated/negative-path tests; and actual local/runtime checks where available. GitHub Actions, OIDC, Vercel and other third-party CI/deployment statuses are supplementary telemetry only, never authoritative acceptance evidence. Never claim a check ran when it did not.

Record exact SHA, changed paths, commands, results, logs/test IDs, DB read-back evidence, limitations and next action in the governance ledger/state. Use [SUPABASE-VERIFIED], [STATIC-VERIFIED], [RUNTIME-LOCAL], [UNVERIFIED], BLOCKED and NOT TESTED accurately. Missing access means BLOCKED/UNVERIFIED, not PASS. Never weaken security or migration guards to manufacture a pass. No production DB mutation without explicit approval.

Every implementation agent MUST read ADR-017 and the verification protocol before acting and MUST apply this rule after every slice through launch. If any instruction conflicts with this rule, stop and resolve the conflict; do not bypass it.


## Founder mandate — canonical Supabase runtime, replaceable provider adapter

- DeGame already has its canonical Supabase project and authentication. Reuse the existing project and existing Supabase Auth; do not create a second cloud Supabase project, paid branch, duplicate identity store, or replacement auth system as a prerequisite for development or ordinary authenticated verification.
- Current canonical runtime project is `dxijsbbdtwtbwdaajiyn` (Supabase project `degametv`, ACTIVE_HEALTHY, PostgreSQL 17). Treat this identifier as deployment/configuration metadata only; never hardcode project IDs, URLs, keys, vendor names or credentials in product/domain logic.
- Supabase is the current configured implementation behind the database/auth provider boundary. Keep provider-specific SDKs and configuration confined to the adapter/integration layer; domain features consume stable application ports/contracts. Preserve the existing Supabase Auth user/session lifecycle and existing database/RLS contracts. A future self-hosted PostgreSQL or another provider must be swappable by replacing adapter/configuration, not rewriting product modules.
- Runtime app configuration must be injected through environment/configuration and secret adapters. Public publishable keys may be client-side; service-role/database credentials remain server-side only. Never commit secrets or place privileged credentials in browser bundles.
- Verification policy: use the existing canonical Supabase project for read-only schema/auth/config inspection and explicitly non-destructive integration smoke tests. Run migration replay, SQL security suites and destructive/lifecycle fixtures against the repository's ephemeral local Supabase/PostgreSQL stack (the same Supabase engine and migration contracts), not against production and not against a newly provisioned paid cloud project. Authenticated browser fixtures should use Supabase Auth in that isolated local stack unless a separately approved non-production fixture on the canonical project is available. Do not mutate real user, wallet, payment, ticket, identity or creator data to satisfy tests.
- The GitHub OIDC remote-test-environment control plane and `DEGAME_CI_CONTROL_*` variables are not prerequisites for the normal local-Supabase verification path. Do not configure them to point tests at the canonical production project: the existing `ci-test-environment` function explicitly rejects using its own project as the disposable test target. Reconcile/remove that unnecessary remote-target dependency only after local migration replay and equivalent verification are working; do not weaken safety checks.
- No new Supabase project/branch, database migration, production setting change, or auth mutation is authorized by this mandate. This is an architecture and verification direction, not permission to alter production data.
