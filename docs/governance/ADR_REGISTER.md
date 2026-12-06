# DeGameTV Architecture Decision Register

**Purpose:** Record durable product-specific architecture decisions. Preserve superseded decisions; never silently rewrite history.

## ADR-001 — Canonical catalogue, event, ticket, payment, entitlement, ledger, notification and provider systems must be reused; no duplicate domain systems.

**Status:** Baseline principle recorded; implementation conformance not yet audited.

## ADR-002 — A creator receives Studio access only after ordinary registration, application, verification and approval.

**Status:** Baseline principle recorded; implementation conformance not yet audited.

## ADR-003 — Payment-confirmed entitlements only; provider-confirmed live lifecycle; signed webhook/status reconciliation; protected playback; no fake integrations or fabricated revenue/views.

**Status:** Baseline principle recorded; implementation conformance not yet audited.

## ADR-004 — Providers, domains, branding and credentials are configuration, never hardcoded.

**Status:** Baseline principle recorded; implementation conformance not yet audited.

## ADR-005 — Preserve portability of customer content/data and do not claim production readiness without end-to-end evidence.

**Status:** Baseline principle recorded; implementation conformance not yet audited.


## ADR workflow
Each new ADR must include: ID, title, status (proposed/accepted/rejected/superseded), date, context, decision, alternatives, consequences, security/data implications, migration/rollback plan, owner approval where required, and verification evidence.

## Decision rules
- Do not treat a baseline principle as proof that code conforms.
- Do not approve an irreversible migration without a recovery and reconciliation plan.
- External provider activation requires credentials, legal/rights clearance where applicable, health proof and end-to-end evidence.
- Resolve conflicts before implementation; link the resulting ADR from affected specifications and queue items.