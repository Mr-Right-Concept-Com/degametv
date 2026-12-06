# DeGameTV Ordered Execution Queue

**Authority:** Work the first eligible item in order. Do not skip dependencies or silently reorder. Append new work after existing rows. Blocked items may be bypassed only for independent work, with the reason recorded.
**Statuses:** `todo`, `in-progress`, `blocked: <reason>`, `done T1+T2`, `done with external dependency unproven`.
**Current cursor:** Item 1 — repository baseline audit.

| Order | ID | Work item | Depends on | Status | Exit evidence |
|---:|---|---|---|---|---|
| 1 | DEG-BASE-001 | Audit repo, schema, migrations, functions, clients, providers, CI and existing product docs; reconcile the consolidated implementation register. | Governance baseline | todo | Exact-commit T1+T2 evidence |
| 2 | DEG-IDENTITY-001 | Verify ordinary-user registration, creator application, verification, approval, Studio grants and RBAC. | DEG-BASE-001 | todo | Exact-commit T1+T2 evidence |
| 3 | DEG-CATALOG-001 | Audit canonical catalogue, media ingestion, assets, rights, QC and publication contracts. | DEG-BASE-001 | todo | Exact-commit T1+T2 evidence |
| 4 | DEG-LIVE-001 | Verify live provisioning, provider lifecycle, webhooks, retries, failover and recording/replay. | DEG-BASE-001; DEG-CATALOG-001 | todo | Exact-commit T1+T2 evidence |
| 5 | DEG-COMMERCE-001 | Verify tickets, paid access, checkout, payment reconciliation, entitlements and ledger invariants. | DEG-BASE-001; DEG-LIVE-001 | todo | Exact-commit T1+T2 evidence |
| 6 | DEG-PLAYBACK-001 | Verify protected playback, entitlement enforcement, storage, DRM/geo policy and delivery. | DEG-CATALOG-001; DEG-COMMERCE-001 | todo | Exact-commit T1+T2 evidence |
| 7 | DEG-CREATOR-001 | Verify Studio, storefront, creator tools, analytics and notifications against canonical services. | DEG-IDENTITY-001; DEG-CATALOG-001 | todo | Exact-commit T1+T2 evidence |
| 8 | DEG-OPS-001 | Verify provider registry/Vault, monitoring, backups, native clients, incident response and production release. | Prior applicable items | todo | Exact-commit T1+T2 evidence |

## Queue rules
1. First reconcile existing docs, code, migrations and integrations before implementation.
2. Never create parallel domain models to avoid understanding an existing contract.
3. New ideas are classified and appended; dependencies and ordering are preserved.
4. Every completion records commit SHA, T1, exact-SHA T2, tests, limitations and external dependency status.
5. Do not activate unproven providers or regulated flows.
6. Refine the queue after the baseline audit using actual repository findings.
7. This queue is a starting point, not a claim that the listed capabilities are missing or implemented.