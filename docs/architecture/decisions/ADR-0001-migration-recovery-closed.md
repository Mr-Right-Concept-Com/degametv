# ADR-0001: Treat Migration Recovery and Production Baseline as a Closed Milestone

- **Status:** Accepted
- **Date:** 2026-12-17
- **Scope:** DeGameTV repository and its database delivery workflow

## Context

The project has completed its migration-recovery and production-baseline milestone and has explicitly moved on to product development. Repeatedly reopening historical migration reconciliation, replay repair, or baseline creation creates unnecessary churn, risks disturbing an established foundation, and diverts effort from the product roadmap.

The repository already contains the production schema baseline at:

`supabase/migrations/20261217135129_production_schema_baseline.sql`

This ADR records the project decision that this milestone is closed. It is a governance decision, not a claim that every historical tool run or check was universally successful.

## Decision

The following work is **CLOSED** and must not be reopened as routine work:

1. Reconcile the archived local migration set (278 files) against the historical production migration ledger (276 records).
2. Rework migration-replay/CI recovery as part of the already-completed recovery milestone.
3. Recreate, regenerate, or repeatedly re-audit the production schema baseline.

The existing production schema baseline and the accepted recovery outcome are the reference point for subsequent development. Continue with the next product-development priorities.

## Reopening Gate — Exception Only

A closed item may be reopened only when **both** conditions are met:

1. There is new, concrete evidence of a material regression or production-impacting defect in the established migration/baseline state; and
2. The proposed investigation is narrowly scoped to that evidence, explains the impact, and identifies why it cannot be addressed safely through normal forward-only development.

Before any reopening, document the evidence, affected systems, risk, and proposed scope, then obtain explicit founder approval.

The following are **not** sufficient grounds to reopen a closed item:

- Routine status reviews or a desire to repeat previous checks.
- Old, already-known logs or workflow results without evidence of a current regression.
- A newly noticed historical mismatch that does not affect the accepted current state.
- Preference for another baseline, another replay, or a cleaner historical migration ledger.
- A new feature requiring an additive schema change.

If a new feature needs database changes, use the established forward-only, additive migration process. Do not rewrite historical migrations or recreate the baseline.

## Operating Constraints

- Do not edit, rename, reorder, or rewrite historical migration files as part of ordinary feature work.
- Do not recreate or replace the production baseline.
- Do not run production DDL, migration repair, or destructive database operations merely to revisit the closed milestone.
- Preserve the existing Supabase project, authentication system, wallet, ledger, and financial infrastructure.
- Keep database and application integrations provider-agnostic; providers must be accessed through adapters and must not be hardcoded, including in database design.
- Implement new product capabilities end-to-end and verify the relevant user lifecycle.
- Work directly on `main`; do not create branches or pull requests.

## Consequences

The team can proceed with product work without repeatedly paying the cost or risk of migration-recovery exercises. Future schema evolution remains possible through scoped, additive, forward-only changes. This decision does not prevent responding to a genuine regression; it requires evidence and explicit approval before reopening the closed milestone.

## Supersession

This ADR remains in force until replaced by a later accepted ADR that explicitly references and supersedes it. A routine task, audit, or implementation prompt does not supersede this decision.
