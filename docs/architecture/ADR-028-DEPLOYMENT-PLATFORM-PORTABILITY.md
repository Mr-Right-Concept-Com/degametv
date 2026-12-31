# ADR-028 — Provider-Agnostic Deployment and API-First Development Tooling

**Status:** Accepted — founder confirmed 2026-12-31.

Cloudflare is DeGame's current temporary deployment target, not a permanent or hardcoded architecture dependency. Deployment must be exposed through a DeGame-owned typed port/contract and centralized provider registry/factory/configuration boundary. Cloudflare-specific behavior belongs only in its adapter. Product/domain logic, database routines, UI and generic workflows must not scatter Cloudflare/Vercel URLs, account/project/resource IDs, CLI assumptions or credentials. The active deployment provider is selected through validated, versioned, auditable configuration and secret references. Provider adapters must be switchable, replaceable, disableable and removable without rewriting domain logic.

The provider-neutral deployment contract must cover artifact delivery, deployment creation/promotion/rollback, domain/route binding, runtime configuration and secret references, health/readiness, logs/observability and deployment status. Unsupported capabilities are declared, never faked. Cloudflare remains the current temporary deployment platform until the founder selects another. Production must not be deployed to Vercel.

Prefer authorized GitHub, database, Cloudflare and other connected APIs for tasks they can safely perform. Use a Vercel checkout/sandbox only when a checked-out filesystem, local toolchain, browser/device runtime, isolated execution or another capability unavailable through APIs is genuinely required. When needed, resume the existing DeGame sandbox associated with ogbuefiigotuk@gmail.com; inspect identity, branch, HEAD, snapshot and working tree before changes. Do not create another sandbox/project as a workaround. Vercel is development/testing only.

Batch related API operations and avoid redundant reads, unnecessary checkouts, idle sandbox sessions, duplicate builds and needless deployments. Never reduce required verification or security to save cost. This ADR operates alongside ADR-012, ADR-016, ADR-017, ADR-021 and ADR-022; it does not waive main-only discipline, independent T1–T5 + PostgreSQL verification, migration safety, approval gates or production authorization.

## Alternatives considered

- Permanently hardcode Cloudflare: rejected due to lock-in.
- Scatter vendor conditionals through application and workflow code: rejected due to fragmentation and unsafe removal.
- Always check out Vercel: rejected because APIs can complete many tasks more efficiently.
- Never use a sandbox: rejected because some filesystem/runtime/browser tests require one.
- Deploy production to Vercel: rejected by founder direction.

## Consequences and migration

Inventory deployment scripts, workflows, runtime configuration and DNS/route bindings. Define the typed provider-neutral contract, wrap the current Cloudflare path as its first adapter without changing operational behavior, add conformance/configuration/secret-isolation tests, prove a second test adapter can be selected without product-code changes, then migrate callers incrementally. Keep the current path as rollback until independently verified.

## Security and verification

Provider credentials remain in DeGame Central Admin Vault or approved secret references, never source, logs, database business rows or browser bundles. Provider switching requires least privilege, environment separation, audit, provenance and rollback evidence. Acceptance requires exact-main read-back, static/type/build checks, adapter conformance, configuration/secret isolation tests, safe deployment dry-run and ADR-017 T1–T5 + PostgreSQL evidence for affected contracts. This ADR is a decision, not proof of implementation.