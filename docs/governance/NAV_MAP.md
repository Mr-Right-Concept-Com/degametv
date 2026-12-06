# DeGameTV — Product Navigation and Implementation Map

**Repository:** `Mr-Right-Concept-Com/degametv`  
**Status:** Initial governance map. Source locations below must be populated and verified from the current repository; this document does not assert that uninspected routes or services exist.

## Authoritative documents

- [Autonomous Engineering Master Prompt](../MASTER_PROMPT.md)
- [Product Governance Control Index](CONTROL_INDEX.md)
- [Product Constitution](PRODUCT_CONSTITUTION.md)
- [Architecture Decision Register](ADR_REGISTER.md)
- [Verification Protocol](VERIFICATION_PROTOCOL.md)
- [Strategic Roadmap](ROADMAP.md)
- [Ordered Execution Queue](QUEUE.md)
- [Current Development State](STATE.md)
- [Implementation and Evidence Ledger](LEDGER.md)
- [This Navigation Map](NAV_MAP.md)

Read root `AGENTS.md`, README, product-specific build standards, audit reports and detailed specifications as well. Existing product documents remain authoritative in their domain.

## Product surfaces and routes

| Surface / journey | Route or entry point | Main UI/components | Backend/API | Data contracts | Tests | Status / evidence |
|---|---|---|---|---|---|---|
| To be inventoried from source | TODO | TODO | TODO | TODO | TODO | Not yet audited |

## Frontend and application architecture

| Capability | Source paths | Entry points | Shared contracts | Status / evidence |
|---|---|---|---|---|
| Application shell and routing | TODO | TODO | TODO | Not yet audited |
| Authentication and identity | TODO | TODO | TODO | Not yet audited |
| Main product journeys | TODO | TODO | TODO | Not yet audited |
| Admin / control plane | TODO | TODO | TODO | Not yet audited |

## Backend, services and execution

| Domain capability | API / function / worker | Service / adapter | Trigger or event | Tests | Status / evidence |
|---|---|---|---|---|---|
| To be inventoried from source | TODO | TODO | TODO | TODO | Not yet audited |

## Database and data ownership

| Database object / schema | Migration source | RLS / authorization | RPC / trigger / function | Consumers | Status |
|---|---|---|---|---|---|
| To be inventoried from connected schema and migrations | TODO | TODO | TODO | TODO | Not yet audited |

## Providers and external dependencies

| Capability | Provider adapter / registry | Secret/config source | Primary / fallback | Health / webhook tests | Status |
|---|---|---|---|---|---|
| To be inventoried from source and runtime configuration | TODO | TODO | TODO | TODO | Not yet audited |

## Tests, CI and deployment

| Layer | Location / command | Coverage | Last verified SHA | Result |
|---|---|---|---|---|
| Unit / integration | TODO | TODO | Not yet verified | TODO |
| Browser / application E2E | TODO | TODO | Not yet verified | TODO |
| CI workflows | TODO | TODO | Not yet verified | TODO |
| Deployment / runtime | TODO | TODO | Not yet verified | TODO |

## Maintenance rules

1. Populate this map during the mandatory baseline preflight using actual source, database and CI evidence.
2. Link every queue slice to the paths and contracts it touches.
3. Update this map in the same run as any route, API, service, database object, provider, worker, test or deployment change.
4. Do not invent paths, routes, provider bindings or database objects. Use `NOT_FOUND`, `NOT_CONFIGURED`, or `NOT_VERIFIED` accurately.
5. Link each material row to relevant queue IDs, ADRs, migration IDs, tests and ledger entries.
6. Preserve history through the ledger; this map describes the current verified topology, not intended functionality.
