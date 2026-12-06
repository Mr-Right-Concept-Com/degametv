# DeGameTV Verification Protocol

## Evidence standard
A claim is verified only when reproducible evidence identifies the exact commit, command/test, result and limitations. Documentation, a green build, a successful HTTP response or a queued job alone does not prove a production capability.

## T1 — Local/repository verification
- Run the repository's documented install, lint, typecheck, unit/integration and build commands.
- Run focused tests for the changed domain and negative authorization/failure cases.
- Validate migrations, rollback/replay behavior and schema/type consistency.
- Inspect secrets, provider boundaries, RLS/RBAC, idempotency and logs as relevant.
- Record skipped or unavailable checks explicitly.

## T2 — Exact-commit verification
- Fetch changed files at the target commit and verify exact content.
- Verify migrations and generated artifacts correspond to that commit.
- Verify CI results and relevant integration evidence.
- Record the exact SHA, test IDs, logs/evidence references and unresolved limitations.

## Product-specific gates
- Canonical catalogue, event, ticket, payment, entitlement, ledger, notification and provider systems must be reused; no duplicate domain systems. A creator receives Studio access only after ordinary registration, application, verification and approval. Payment-confirmed entitlements only; provider-confirmed live lifecycle; signed webhook/status reconciliation; protected playback; no fake integrations or fabricated revenue/views. Providers, domains, branding and credentials are configuration, never hardcoded. Preserve portability of customer content/data and do not claim production readiness without end-to-end evidence.
- Provider-backed capabilities remain disabled/unproven until their own integration evidence exists.
- Legal, rights, financial and owner approvals are explicit gates, not inferred from code.

## Release decision
Release is GO only when all critical gates pass and no unresolved P0/P1 blocker remains. Otherwise record NO-GO with reasons. Never claim production readiness from documentation alone.