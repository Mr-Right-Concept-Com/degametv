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
