# ADR-017 — Risk-proportionate independent verification; CI is non-authoritative

**Status:** Amended and accepted by founder instruction — 2026-12-31. This amendment supersedes the original per-slice T1–T5 + PostgreSQL stop-the-line rule.
**Scope:** All DeGame implementation, database, integration, operational and release work.

## Context
The original all-layers-after-every-slice requirement coupled unrelated frontend, documentation and test work to unavailable database/runtime access. DeGame still requires honest evidence, secure authorization, database integrity and safe production controls.

## Decision
1. Verification is risk-proportionate. T1 source/diff read-back applies to code slices; relevant T2 static checks apply to executable slices; T3/PG applies only when database schema, migrations, SQL, RLS, grants, database functions, persistence semantics or DB contracts are affected; T4 covers affected behavior; T5 applies when runtime journeys change and an authorized runtime is available.
2. A blocked slice does not block unrelated work. Dependent work may proceed only when assumptions/contracts are explicit and it does not present unverified behavior as working.
3. `VERIFIED` requires every applicable gate to pass. `PRODUCTION-CERTIFIED` is a separate release disposition. Missing evidence is never a pass.
4. Security-critical changes require positive and negative server-side authorization tests. UI visibility is not authorization.
5. Database-affecting work requires actual PostgreSQL evidence. No production DDL, migration-history repair, destructive operation or data mutation without explicit founder approval. Never use real customer or financial records as test fixtures.
6. Stop-the-line applies to security regressions, data corruption, unsafe migrations, credential exposure, financial-integrity defects, unresolved critical contracts and production promotion—not unrelated development.
7. CI/deployment signals are supplementary, not sole acceptance authority.
8. Record exact commit, paths, risk tier, applicable checks, commands/results, evidence, limitations, disposition and next action.
9. This amendment does not authorize production deployment, DDL, payment/payout/provider activation, DNS/secrets changes or other separately approval-gated operations.

## Verification model
See [VERIFICATION_PROTOCOL.md](VERIFICATION_PROTOCOL.md) for risk tiers, applicability and evidence templates. This amended decision supersedes conflicting earlier ADR-017 wording in repository instructions and governance summaries.
