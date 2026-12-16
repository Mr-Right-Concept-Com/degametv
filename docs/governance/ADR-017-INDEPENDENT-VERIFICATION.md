# ADR-017 — Independent T1–T5 + PostgreSQL verification; CI is non-authoritative

**Status:** Accepted — founder-mandated 2026-12-16  
**Scope:** Every DeGame implementation slice and every human contributor, AI coding agent, automation and release operator.  
**Duration:** Until the founder explicitly declares DeGame launched and supersedes this decision through a new accepted ADR.

## Context
The founder requires independent verification after every slice. GitHub Actions, GitHub OIDC, Vercel and third-party CI/deployment results are not acceptance authority. A commit, build, migration file, screenshot, HTTP response or remote status alone does not prove that the product journey, database permissions or runtime behaviour works.

## Decision
1. Apply the complete T1–T5 + PG protocol in [VERIFICATION_PROTOCOL.md](VERIFICATION_PROTOCOL.md): exact-commit source read-back; independently executed static/release checks; direct PostgreSQL schema/migration/roles/grants/RLS/FORCE RLS/policy and behavioural verification when relevant; functional/authenticated/negative-path testing; and actual local or authorized runtime execution.
2. Treat each implementation slice as a stop-the-line unit. Do not start the next slice until the current one has an evidence-backed disposition. VERIFIED requires every applicable layer to pass.
3. CI/deployment systems are supplementary telemetry only. Their green status cannot certify a slice; their failure does not alone prove source failure.
4. Record exact repo, branch, SHA, changed paths, commands, exit codes, test IDs, logs, DB read-backs, runtime observations, skipped checks, limitations and next action in STATE and LEDGER.
5. Missing access or unexecuted checks are BLOCKED, UNVERIFIED or NOT TESTED, never PASS. Do not invent evidence or weaken security/migration guards.
6. Database checks are read-only by default. Production mutations require explicit founder approval.

## Alternatives considered
- Remote CI as acceptance authority — rejected.
- T1/T2-only verification — rejected as insufficiently explicit.
- Verification only at release — rejected because unverified defects compound across slices.

## Consequences
Implementation proceeds in small slices with independent evidence checkpoints. Throughput may slow when access is unavailable; this is intentional. Existing code is not retroactively certified.

## Security, data and rollback
Preserve least privilege, tenant isolation, FORCE RLS, append-only financial/audit controls and migration safety. This ADR changes governance only; it introduces no schema or runtime change. No production DDL, migration repair, destructive test, payment or customer communication is authorized by this ADR.

## Verification
Read back this ADR, its register entry, agent instructions, Master Prompt and Verification Protocol at their exact commit. This confirms governance propagation only, not runtime/product acceptance.
