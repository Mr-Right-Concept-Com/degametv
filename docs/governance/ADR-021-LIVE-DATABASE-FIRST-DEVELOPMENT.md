# ADR-021 — Live-Database-First Development and Concurrent Migration Reconciliation

**Status:** Accepted — explicit founder direction, 2026-12-19.  
**Scope:** All DeGame implementation, verification, schema evolution and feature delivery.  
**Supersedes:** Conflicting workflow clauses that require isolated/disposable databases as the normal development or verification target, defer migrations until after code work, or make unrelated baseline/migration blockers a blanket stop on independent product slices. Historical ADRs and audit records remain immutable evidence; this decision changes the forward operating rule.

## Context

The founder requires the GitHub `main` repository and the existing canonical live database to remain continuously aligned. Feature work must not accumulate unapplied migrations or depend on a separate disposable database as the default workflow. The 17-screen programme and Obi's 22-step E2E case study must begin on independent slices even while unrelated baseline or provider items remain open.

## Decision

1. **One live source of truth.** The canonical GitHub repository on `main` and the existing canonical DeGame database are the authoritative development pair. Current database: existing project `dxijsbbdtwtbwdaajiyn`; use connected project metadata/configuration, never hardcode its ID, URL, vendor or credentials in product/domain code.
2. **No isolated/disposable DB workflow.** Do not create, use, require or fall back to isolated, disposable, throwaway, ephemeral, branch or separately provisioned databases for ordinary development, migration replay or verification. Remove this as a standing workflow requirement. Do not create a second cloud project or database.
3. **Migration with the feature.** For every database-affecting slice, prepare the forward-only migration alongside its code, review the live schema/history and dependent contracts, apply the approved migration to the canonical live database as part of that same slice—not in a later handoff—and immediately read back schema, grants, RLS, constraints, indexes, routines and migration ledger. Commit the exact migration to GitHub in the same slice. Never leave an applied live migration without its matching repository artifact, or a feature knowingly waiting on a later migration.
4. **Live verification.** Prefer direct read-only PostgreSQL inspection and safe, non-destructive live integration checks. Use real application paths and existing records only where safe and authorized. Synthetic test data may be created only in explicitly approved, isolated tenant/test namespaces within the canonical live database, with strict ownership, expiry and cleanup controls; never mutate real customer, identity, wallet, ticket, payment, entitlement, creator or financial records to manufacture test evidence.
5. **Production safety remains binding.** This ADR is not permission to drop/alter existing customer data, reset the database, rewrite migration history, repair ledger records, weaken RLS/grants, bypass authorization, activate providers, charge money, send customer communications, or perform irreversible/destructive changes. Such operations still require a separate, specific approval and evidence-backed rollback/recovery plan. If a migration cannot be safely applied additively, stop only that affected DB-dependent slice and continue independent UI/API/documentation work.
6. **Migration-history integrity.** Preserve all historical migration files and the live migration ledger. Never use `db push`, repair, reset, force, rename/reorder or destructive history manipulation as a shortcut. Reconcile existing discrepancies read-only; new changes are forward-only and uniquely versioned.
7. **No blanket blocker.** The baseline audit, migration-history reconciliation, Expo audit and provider gaps do not block independent screen/Obi work. Work from canonical contracts and existing schema; isolate genuine dependencies at the smallest affected capability. Do not invent mock success or claim an unapplied DB contract works.
8. **17 screens + Obi begin now.** Start the 17-screen route/reference programme and Obi's 22-step case study in dependency order, beginning with viewer discovery/identity and existing-contract screens. M06/M07 remain one canonical live-room implementation. Map every slice to screen references, Obi steps, routes, APIs, domain services and live DB contracts.
9. **Verification.** Preserve amended ADR-017 risk-proportionate verification; T3/PG is mandatory for database-affecting work. T3/PG evidence is against the canonical live database using read-only or safe non-destructive probes. Destructive database fixtures are not permitted on live data; if a test requires destructive fixture semantics, redesign it as a non-destructive contract/transactional proof or mark that exact check NOT TESTED/BLOCKED. Never claim a pass without evidence.
10. **Continuous reconciliation.** Each slice updates source, migration (if any), queue, state, ledger and navigation map; reads back the exact GitHub commit and live DB result before the next slice.

## Alternatives considered

- Continue using disposable local/remote databases and defer live migrations: rejected by the founder.
- Apply all feature migrations in a later batch: rejected because it creates source/database drift.
- Force destructive tests against production: rejected as unsafe and unnecessary.
- Stop all product work until migration history is reconciled: rejected; independent product slices must proceed.

## Consequences

Development is live-first and requires smaller, carefully reviewed additive changes, immediate database read-back and stricter separation between safe live probes and destructive tests. A live migration failure blocks only the affected database-dependent slice. No second database or provider becomes a product dependency.

## Migration and rollback

New schema changes must use additive/expand-first SQL, explicit constraints and indexes, least-privilege grants, RLS preservation, idempotency and a documented forward correction or rollback strategy. Apply each migration through the connected canonical database action, then verify exact resulting state and commit the same migration file. Never roll back by deleting or rewriting applied history; use a reviewed forward correction.

## Verification evidence

This ADR records the founder's workflow decision. It does not itself certify any screen, Obi step, migration, runtime or production release. Implementation evidence must be recorded per slice under ADR-017.
