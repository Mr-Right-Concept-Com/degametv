# DeGame Provider Fabric — Swappable Adapter Contract

**Status:** Mandatory architecture contract; implementation must be reconciled against existing provider registry, Vault, service bindings and runtime before code is changed.
**Applies to:** Every external vendor, provider, gateway, model, storage service, media service, identity service, analytics service, notification channel, distribution destination and infrastructure integration.

## 1. Non-negotiable rule

Business logic MUST NOT call a vendor SDK, vendor REST endpoint, vendor webhook parser, vendor-specific enum, vendor URL, vendor credential, or vendor-specific database table directly.

All external capabilities are invoked through a stable DeGame-owned domain port and an adapter selected by the central Provider Fabric. Business services depend on DeGame contracts only. Provider-specific code exists only inside isolated adapters and provider manifests.

A provider can be replaced by changing registry/configuration and, where required, adding a conforming adapter. A replacement must not require rewriting checkout, ticketing, playback, creator, live, notification or other business workflows.

This is provider-agnostic, not provider-blind: adapters explicitly declare their capabilities, limitations, regions, currencies, protocols, quotas, costs and supported operations. The router must never assume that two providers support identical features.

## 2. Required dependency direction

```
Product UI / Domain workflow
          |
          v
DeGame domain service (vendor-neutral)
          |
          v
Capability port / typed contract
          |
          v
Provider Fabric (policy + routing + health + fallback)
          |
          v
Selected adapter (normalise request/response/errors)
          |
          v
External provider API / SDK
```

The dependency direction MUST NOT be reversed. Domain services must not import provider SDKs. Adapters may depend on shared contracts and vendor SDKs. The registry/router may load adapters through an allowlisted adapter catalogue; it must not dynamically execute arbitrary code or import arbitrary package names from user-controlled database values.

## 3. Central control plane

Reuse the existing canonical provider registry, service-provider bindings and Vault/secret-reference model. Do not create another registry or credential store.

The central registry must resolve a provider binding by:
- capability and operation;
- tenant/platform scope and environment;
- enabled/test/live status;
- region, currency, protocol and product constraints;
- declared adapter capability support;
- priority and explicit fallback policy;
- health/circuit-breaker state;
- quotas, rate limits and cost policy;
- secret reference (never raw credential);
- effective time/version and audit history.

Configuration changes must be runtime-readable and versioned. A provider switch must not require a frontend rebuild. Secret values remain server-side in Vault/secret manager; database records store references only. Never expose secret references or credentials to browser clients.

Provider names, IDs, endpoint URLs, models, bucket names, webhook secrets, API keys and account IDs are configuration/registry data, not business-logic constants. Public branding/domain constants are not provider integration configuration and remain governed by the branding/domain registry.

## 4. Adapter contract

Each adapter must implement the DeGame-owned port for its capability and return normalised results. The common envelope should carry:
- `requestId`, `operationId`, `tenantId`, `environment`, `idempotencyKey`;
- selected `providerBindingId` and adapter version for audit;
- typed success payload or normalised error;
- provider reference IDs in opaque metadata, not as domain identity;
- timing, retryability and rate-limit hints;
- trace/correlation IDs.

Normalised errors must distinguish at least: invalid request, unauthorised, forbidden, not found, conflict, rate limited, unavailable, timeout, unsupported capability, provider rejection, and unknown/transient failure. Raw provider error text must not leak secrets or become user-facing domain policy.

Adapters must be stateless where possible. Durable operation state belongs to DeGame's domain records and workflow engine, not adapter memory.

## 5. Capability families

All integrations are registered under capability contracts, not scattered provider-specific branches:

| Capability family | DeGame-owned port examples |
|---|---|
| Payments | create payment, verify, reconcile, refund, dispute, payout/disbursement, FX quote |
| Identity & verification | start verification, upload evidence, retrieve status, verify webhook |
| Email/SMS/push | send transactional message, template delivery, delivery status |
| Media storage | upload session, multipart, sign read/write, copy, delete, lifecycle |
| Video/live | provision stream, ingest credentials, status, stop, record, transcode, package, playback |
| CDN/DRM | publish asset, playback token, key/license, geo/device policy signals |
| AI/model inference | text, image, audio, video, embedding, moderation, rerank, structured output |
| Search & data | search, index, vector operations, cache, queue, analytics sink |
| Social/distribution | OAuth, publish, schedule, delete, destination status, event subscription |
| Observability | logs, metrics, traces, alert delivery |
| Infrastructure | provision, DNS, certificates, compute, database, object storage |

A capability may have multiple adapters, but one operation is routed through one selected binding per attempt. Cross-provider fanout is explicit policy, not an accidental side effect.

## 6. Routing and resilience

Routing is deterministic and explainable:
1. Validate the domain request against the DeGame port schema.
2. Resolve eligible bindings from central configuration.
3. Filter by declared capability, tenant, environment, region, currency, policy and health.
4. Select by configured priority/weighted policy.
5. Execute through the adapter with timeout and idempotency.
6. Normalise and record the outcome.
7. Retry only when the operation is safe and the error is retryable.
8. Fail over only when the operation is safe, the alternative supports the same required semantics, and idempotency/reconciliation rules permit it.
9. Emit audit/telemetry without recording secrets or sensitive payloads.

Never blindly retry a charge, refund, payout, ticket issue, identity decision or social publish. Use idempotency keys and provider reconciliation before replay. A provider outage must not silently change business policy or fulfilment semantics.

## 7. Webhooks and inbound events

Provider webhooks terminate at adapter-owned ingress handlers. The adapter:
- validates signature using the binding's secret reference;
- validates timestamp/replay window and payload size;
- normalises the event into a DeGame domain event;
- deduplicates by provider event identity plus binding;
- persists receipt before acknowledging where required;
- never directly mutates wallet balances, tickets, roles or entitlements.

Domain handlers then apply authorised, idempotent state transitions. Unknown event types are safely recorded/quarantined and observable; they must not be silently treated as success.

## 8. Admin and operational controls

Mission Control must expose a single coherent provider control plane:
- capability → bindings → adapter/version → supported operations;
- test/sandbox/live status and environment isolation;
- health, latency, error rate, quota and cost signals;
- primary/secondary/backup priority and failover policy;
- region/currency/tenant scope;
- secret reference status (never secret contents);
- test connection / synthetic test;
- controlled enable/disable/switch with permission, step-up where required, confirmation and audit;
- rollback to a prior configuration version.

A provider switch is blocked when the new adapter lacks a required capability, has no valid secret reference, fails its health/synthetic test, or violates tenant/environment constraints. Test mode must never be allowed to fulfil production orders.

## 9. Security and compliance boundaries

- No credentials in source, client bundles, SQL fixtures, logs, test snapshots or provider manifests.
- No provider SDK in domain/UI packages.
- No arbitrary adapter loading from DB values.
- Validate all adapter input/output at runtime (Zod or the repository's canonical validator).
- Enforce tenant isolation and least privilege at the server boundary.
- Keep payment card data and identity evidence within approved provider/DeGame boundaries; do not log raw sensitive payloads.
- Preserve immutable financial ledger and existing canonical transaction/order/ticket models.
- Provider configuration mutations are audited and permission-gated.
- Environment separation is mandatory: local/test/staging/production bindings cannot bleed into one another.

## 10. Tests required before a provider is selectable

Every adapter must have:
- contract conformance tests shared across all adapters for its capability;
- schema validation and malformed-response tests;
- timeout, rate-limit, auth failure and provider outage tests;
- idempotency/replay and webhook signature/deduplication tests where applicable;
- secret redaction tests;
- capability declaration tests;
- sandbox contract tests when the provider offers a sandbox;
- routing tests proving the same domain service works with two fake adapters without code changes;
- switch/rollback tests proving registry configuration selects a different adapter without rebuilding the product.

CI must include a static architecture guard that rejects vendor SDK imports and direct vendor endpoint/credential references outside approved adapter, manifest and webhook-ingress directories. Exceptions must be explicit, narrow, reviewed and tested; no blanket allowlist.

## 11. Migration strategy

1. Inventory every existing provider call, SDK, endpoint, env var, Vault secret, webhook and provider-specific table.
2. Map each call to an existing or required DeGame capability port.
3. Reuse existing provider registry/service bindings/Vault. Resolve duplicate/legacy config stores by consumer mapping; do not merge tables blindly.
4. Define contract and adapter tests before moving a call.
5. Implement one capability family at a time behind a compatibility facade.
6. Route existing workflows through the facade without changing business outcomes.
7. Prove parity with existing tests and provider sandbox/recorded fixtures.
8. Enable registry routing in shadow/test mode, then controlled production rollout.
9. Remove direct vendor calls only after consumer search, telemetry and rollback window prove they are unused.
10. Keep old configuration readable until migration is verified; never delete or rotate live secrets without an approved cutover plan.

## 12. Definition of done

A capability is provider-agnostic only when:
- domain/UI packages contain no vendor SDK imports or provider-specific business branches;
- every outbound call crosses a typed DeGame port and central router;
- every adapter declares and passes capability conformance;
- provider selection is runtime-configurable and audited;
- secrets are referenced from Vault and never exposed;
- two adapters can be swapped in tests without domain-code changes;
- retry/failover preserves idempotency and financial/access invariants;
- observability identifies binding/adapter/version without leaking sensitive data.

“Zero hardcoded providers” is an enforceable architecture invariant, not a documentation-only preference. Existing integrations are not considered compliant until they are inventoried, migrated and covered by the architecture guard.


## 13. Persistence, database and platform-service adapters

Database and platform infrastructure are providers too. Supabase, Postgres hosting, authentication, object storage, realtime, queues/workflows and secret management must not leak into DeGame domain workflows or frontend surfaces.

Required DeGame-owned ports include:
- **Persistence:** domain repositories, transactions/unit-of-work, optimistic concurrency, idempotent writes, pagination and durable outbox operations.
- **Relational database:** connection/transaction execution, migrations/schema capabilities, advisory/row locks and health. A configured database adapter must declare SQL dialect, isolation/locking semantics, supported constraints/indexes, backup/restore and migration capabilities.
- **Identity/session:** user lookup, credential/session verification, refresh/revoke, claims and step-up signals.
- **Object storage:** upload sessions, multipart/resume, signed read/write, copy, delete, lifecycle and retention.
- **Realtime:** authenticated subscriptions, publish, presence and delivery cursors.
- **Queue/workflow:** enqueue, claim/lease/heartbeat, retry, dead-letter, schedule and durable workflow state.
- **Secrets/Vault:** resolve opaque secret references, rotate/version, revoke and audit without exposing secret values to domain callers.

### Database-specific rules

1. The database stores DeGame domain facts, opaque provider keys, capability bindings and secret references. It must not contain vendor-specific API payloads, signature algorithms, fixed provider allowlists, provider URL construction, provider-specific business branches or vendor-specific success semantics in domain functions/triggers/constraints/policies.
2. SQL functions and triggers enforce DeGame invariants only: ownership, authorization, state transitions, idempotency, transactional financial rules, inventory and referential integrity. A provider adapter performs vendor-specific translation before/after the domain operation.
3. Provider registry rows may identify an adapter by opaque key, but the DB value must resolve only through a code-owned allowlisted adapter catalogue. Never dynamically import code or execute arbitrary SQL from a DB value.
4. A configured relational database is selected per environment, not per business operation. Do not fail over an in-flight financial transaction to another database. Database replacement requires schema compatibility, consistent snapshots, migration rehearsal, backup/restore and cutover/rollback evidence.
5. Keep PostgreSQL/Supabase-specific persistence implementation inside the Supabase/Postgres adapter and platform bootstrap. Use portable domain contracts and explicit dialect-specific migration adapters where true portability is possible. Do not claim every SQL migration is portable merely because the repository has a database port.
6. Never weaken RLS, RBAC, tenant isolation, transaction isolation or immutable ledger guarantees to accommodate an adapter abstraction. Preserve existing Postgres invariants during the migration.
7. Frontend packages must not import database clients for business operations. They call versioned DeGame APIs. Temporary direct reads may remain only as a documented compatibility exception with least-privilege grants, RLS and a removal owner/date.

### Current known non-conformance (2026-12-15)

- Payment checkout/verify/webhook/refund provider branches remain inline in domain Edge Functions.
- Email provider request/response handling remains inline in the dispatcher.
- AWS-specific media/storage logic and Gemini-specific assistant routing remain in non-adapter workflow functions.
- Four connected database routines contain fixed provider names/allowlists: `admin_configure_email_provider`, `admin_configure_payment_provider`, `create_guest_payment_order` and `get_email_provider_runtime_config`. `create_guest_payment_order` is used by the current cinema checkout path.
- Frontend and Edge Functions still use Supabase client, Auth, PostgREST/RPC, Storage and Realtime directly. The Supabase persistence/platform adapter boundary is not yet complete.

These are confirmed migration tasks, not acceptable permanent exceptions. The detailed source/database inventory is in `docs/audits/2026-12-15-provider-migration-reconciliation.md`. Do not mark the Provider Fabric complete until all call sites are migrated and static architecture checks enforce the boundary.
