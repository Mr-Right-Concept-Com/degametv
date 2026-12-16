# DeGame Agent Operating Rules

This file is a lowercase discovery alias for coding agents and delegated automation. The canonical detailed instructions are in root `AGENTS.md` and `docs/MASTER_PROMPT.md`.

## Mandatory before any work
1. Read `docs/MASTER_PROMPT.md` in full.
2. Read `AGENTS.md` and `docs/governance/CONTROL_INDEX.md` and follow the full linked control set.
3. Read accepted ADR-017 in `docs/governance/ADR_REGISTER.md` and the full `docs/governance/VERIFICATION_PROTOCOL.md`.
4. Follow main-only execution; do not create branches or pull requests.

## Non-negotiable verification gate — until DeGame launch
After every implementation slice, independently execute and record applicable T1–T5 + direct PostgreSQL (PG) verification. Read back exact committed source at its SHA; run local static/release checks; inspect actual DB schema, migrations, roles, grants, RLS/FORCE RLS and behaviour when database contracts are affected; exercise functional/authenticated/denied/failure paths; and run the actual app/service in an available runtime. Do not start the next slice until the current slice has an evidence-backed disposition.

GitHub Actions/OIDC, Vercel and all third-party CI/deployment statuses are supplementary telemetry only, never acceptance authority. They cannot substitute for source read-backs, locally executed tests, direct PostgreSQL evidence or runtime verification. Unexecuted checks must be marked BLOCKED, UNVERIFIED or NOT TESTED—not PASS. Never claim evidence that does not exist or weaken security/migration guards to manufacture success.

This rule applies to every human or AI agent and every code, test, migration, documentation, integration and release slice until the founder explicitly declares DeGame launched and supersedes ADR-017 through a new accepted ADR. If instructions conflict, stop and resolve the conflict; do not bypass the gate.
