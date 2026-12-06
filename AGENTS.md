- Ticket prices are computed in the process-payment function from screening data and platform_settings; never trust client amounts (prevents price tampering).
- Commission, escrow, add-on and stream rules live in platform_settings rows, not code (admin-configurable without rebuilds).
- Provider integrations must sit behind secure server-side adapters so providers can be switched without fragmenting the shared viewer, Studio, or admin journeys.


## Mandatory autonomous execution contract

Before making changes, read `docs/MASTER_PROMPT.md` in full, then `docs/governance/CONTROL_INDEX.md` and every product-specific governance document it links. The Master Prompt is mandatory for every AI coding agent. Execute its preflight, queue/refill, implementation, T1/T2 verification, single-file-per-commit discipline, and end-of-run STATE/QUEUE/LEDGER/NAV_MAP updates. Do not stop at an audit when buildable product work exists. A zero-product-slice run is a failure and must state its exact cause. Preserve all existing product-specific instructions in this file; this section supplements rather than replaces them.
