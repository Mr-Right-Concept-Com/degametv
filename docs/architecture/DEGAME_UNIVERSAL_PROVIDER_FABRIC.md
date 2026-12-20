# DeGame Universal Vendor & Provider Fabric

**Status:** Architecture/source foundation committed; capability-by-capability runtime reconciliation and staging certification remain open.  
**Repository:** `Mr-Right-Concept-Com/degametv`  
**Control plane:** `service_provider_bindings` + Vault-backed secret references + `admin-provider-control` + Admin `ProviderRegistryPanel`.

## Objective

Every external vendor integration in DeGame must follow one governed lifecycle:

1. Register a provider under a typed capability.
2. Configure its HTTPS base URL, relative operation endpoints and non-secret settings.
3. Store test/live credentials and webhook secrets through the server-side Vault control plane.
4. Run an authenticated server-side health/configuration probe.
5. Enable test mode only after its contract and health probe pass.
6. Validate the capability's real operation against its provider sandbox.
7. Add live credentials/secrets, verify callbacks/data permissions/settlement/rollback and explicitly confirm live activation.
8. Route requests at runtime by capability, enabled state, mode, health, optional region/currency, default and priority.
9. Disable or detach only after dependency checks; preserve records and provider identity needed for historical callbacks and reconciliation.

No provider credentials, secret references, private endpoint maps or internal URLs may be returned to browser/public DTOs. Runtime changes must not require a frontend rebuild. No provider is activated merely because it is registered.

## Canonical control plane

The existing `service_provider_bindings` registry is canonical. The system must not create a parallel registry per vendor or capability. Secret rotation remains through the existing Vault-backed RPCs and secret-version ledger. `admin-provider-control` remains the only Admin control-plane API for listing, testing, configuring, disabling and detaching bindings.

The Admin Provider Registry already exposes the full capability set below. New bindings begin disabled and test mode. Secret fields are write-only. Live activation requires the appropriate mode-specific credential, required webhook secret, server-side health probe and explicit Admin confirmation.

## Shared runtime contract

`supabase/functions/_shared/service-provider-fabric.ts` defines:

- The canonical capability union.
- Runtime-only provider config shape.
- Typed capability adapter contract.
- Deterministic candidate resolver.
- Exact capability/provider adapter registry lookup.
- Public metadata projection that strips credentials, secret refs, webhook secrets, endpoint maps and private settings.

Routing rejects disabled, wrong-mode, missing-credential, missing-base-URL, unhealthy and incompatible region/currency candidates. Candidates sort by explicit default, then ascending priority, then provider key. A capability-specific adapter must be registered before an operation can execute. No generic "HTTP 200 means business success" behavior is permitted.

Capability-specific adapters remain responsible for wire protocols, payload validation, signature verification, idempotency, response normalization and business-specific safety. The shared fabric is the common lifecycle/routing layer, not permission to flatten unlike vendor contracts into an unsafe generic call.

## Registered capability families

| Capability | Expected integration owner / operation contract | Notes |
| --- | --- | --- |
| `payments` | `process-live-payment`, payment verification/webhook/refund handlers | Payment provider fabric; Paystack/Stripe/Flutterwave/generic Mobile Money registrations disabled by default. |
| `identity` | `run-identity-provider` | Document, identity and liveness verification; human-review fallback remains authoritative. |
| `bank_verification` | `run-business-provider` | Bank/account validation; must not silently approve incomplete checks. |
| `video_delivery` | Playback authorization and media ingest/control | Provider owns delivery operations; DeGame retains entitlement decisions. |
| `live_streaming` | `media-provider-control`, live stream lifecycle and webhook handling | Stream start/stop, callback signature and recording reconciliation. |
| `email` | `dispatch-email`, `test-email-provider` | Idempotent delivery; no blind fallback after an uncertain submission. |
| `fx_rates` | FX rate consumer | Requires validated quote source, timestamp, currency pair and freshness policy. |
| `storage` | S3-compatible storage adapter and media ingest | Private object storage, signed access, quarantine/delivery bucket separation. |
| `cdn` | CDN signing/purge adapter | Must enforce allowed origins and cache-purge authorization. |
| `drm` | License adapter | Entitlement checks remain DeGame-owned; provider only issues/validates licenses. |
| `sms` | SMS delivery adapter | Delivery receipts and retry/idempotency need capability-specific normalization. |
| `push` | Push notification adapter | Device tokens remain private; provider delivery must not grant entitlements. |
| `geolocation` | Geolocation lookup adapter | Minimize location data and enforce retention/data-processing rules. |
| `analytics` | Analytics ingestion adapter | Provider receives only policy-approved event payloads; no payment secrets or unnecessary PII. |
| `ai_text` | `platform-ai` text inference | Policy, model allowlist, data classification and human review stay DeGame-owned. |
| `ai_moderation` | `platform-ai` moderation workflow | Advisory/moderation signal only; platform policy governs enforcement. |
| `ai_embeddings` | `platform-ai` embedding workflow | Vector dimensions/model compatibility must be validated before index writes. |
| `dns_resolution` | `domain-control` DNS lookup | DNS ownership and route verification remain DeGame-owned. |
| `domain_ssl` | `domain-control` certificate provisioning and signed callbacks | Domain ownership, state machine and certificate activation remain DeGame-owned. |

## Security and operational invariants

- Provider URLs must be public HTTPS origins; endpoint paths are relative and same-origin. Redirects are not trusted.
- Credentials and webhook secrets are stored only through Vault-backed secret references; never hardcode, commit, log, expose, or return them.
- Test and live credentials/secrets are distinct. A live switch must never silently fall back to test credentials.
- Webhook-enabled capabilities declare `settings.webhook_required=true`; the control plane then requires a secret for the selected mode. Existing payment, live-streaming and domain-SSL requirements remain enforced.
- Webhooks must verify provider signatures over the raw body, bind to the correct provider and resource, and process idempotently.
- Retry/fallback is allowed only when the outcome is known to be safely retryable. Unknown delivery/payment outcomes must not trigger duplicate external actions.
- Provider health is not proof that every business operation works. A successful health probe is followed by capability-specific sandbox tests.
- Provider removal is a detach, not deletion of historical records or credentials. Dependency checks and callback/reconciliation retention take precedence.
- No vendor/provider is enabled in production by this architecture change. No migration or production configuration is changed by this document.

## Current implementation boundary and work still required

The repository already contains specialized runtime integrations for payments, identity, bank verification, email, AI inference, S3-compatible storage, media/live streaming, DNS and SSL. The shared provider resolver and Admin lifecycle now provide a common base.

A complete "all vendors" certification still requires an explicit runtime audit and adapter implementation for every registered capability, particularly FX, CDN, DRM, SMS, push, geolocation and analytics. Capability registration or endpoint validation alone does not prove that a real production workflow is wired. Each adapter must have contract tests, sandbox evidence, health checks, webhook tests where applicable, and a documented fallback policy.

## Rollout

1. Review the source-only commits and exact-head static/typecheck.
2. Apply only approved schema changes on staging; no production DDL/DML without separate approval.
3. Configure one sandbox provider per capability and test each operation in isolation.
4. Validate fallback, disable/remove dependency protections, secret rotation and audit records.
5. Obtain separate explicit approval for production configuration/deployment and each live vendor activation.

All unconfigured or newly registered providers remain disabled. Never fabricate a successful provider response or treat a missing provider as success.


## Batch 8B source reconciliation — SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE

The seven generic adapters are implemented as configurable operation clients in `supabase/functions/_shared/providers/`. They accept the existing `ServiceProviderRuntimeConfig` contract from `service-provider-fabric.ts`; operation paths, methods, auth header/scheme, response field paths and idempotency header are supplied by binding runtime configuration. They do not encode vendor URLs, credentials or response schemas. All require enabled bindings, Vault runtime credentials, HTTPS base URL, same-origin relative operation paths and explicit response mappings. No HTTP response is treated as a successful business outcome without normalized fields.

| Capability | Exact runtime source path | Source disposition |
| --- | --- | --- |
| payments | `supabase/functions/_shared/payments/{paystack,stripe,flutterwave,mobile_money}.ts`; `payments/registry.ts`; `process-live-payment/index.ts`; `payment-webhook/index.ts` | SPECIALIZED-EXISTING; webhook now resolves enabled/healthy mode-matched Vault runtime rows through `loadPaymentProviderRegistry`; AWAITING-RUNTIME-EVIDENCE |
| identity | `supabase/functions/run-identity-provider/index.ts` | SPECIALIZED-EXISTING / NEEDS-KEYS |
| bank_verification | `supabase/functions/run-business-provider/index.ts` | SPECIALIZED-EXISTING / NEEDS-KEYS |
| video_delivery | `supabase/functions/get-playback-url/index.ts`; `supabase/functions/authorize-live-playback/index.ts`; `supabase/functions/media-ingest-control/index.ts`; `supabase/functions/media-ingest-worker/index.ts` | SPECIALIZED-EXISTING; dedicated generic adapter mapping still requires contract reconciliation |
| live_streaming | `supabase/functions/media-provider-control/index.ts`; `supabase/functions/live-stream-webhook/index.ts` | SPECIALIZED-EXISTING / NEEDS-KEYS |
| email | `supabase/functions/dispatch-email/index.ts`; `supabase/functions/test-email-provider/index.ts` | SPECIALIZED-EXISTING / NEEDS-KEYS |
| fx_rates | `supabase/functions/_shared/providers/fx.ts` | SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE / NEEDS-KEYS |
| storage | `supabase/functions/_shared/s3-compatible-storage-adapter.ts`; `supabase/functions/media-ingest-worker/index.ts` | SPECIALIZED-EXISTING / NEEDS-KEYS |
| cdn | `supabase/functions/_shared/providers/cdn.ts` | SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE / NEEDS-KEYS |
| drm | `supabase/functions/_shared/providers/drm.ts` | SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE / NEEDS-KEYS |
| sms | `supabase/functions/_shared/providers/sms.ts` | SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE / NEEDS-KEYS |
| push | `supabase/functions/_shared/providers/push.ts` | SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE / NEEDS-KEYS |
| geolocation | `supabase/functions/_shared/providers/geolocation.ts` | SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE / NEEDS-KEYS |
| analytics | `supabase/functions/_shared/providers/analytics.ts` | SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE / NEEDS-KEYS |
| ai_text | `supabase/functions/platform-ai/index.ts` | SPECIALIZED-EXISTING / NEEDS-KEYS |
| ai_moderation | `supabase/functions/platform-ai/index.ts` | SPECIALIZED-EXISTING / NEEDS-KEYS |
| ai_embeddings | `supabase/functions/platform-ai/index.ts` | SPECIALIZED-EXISTING / NEEDS-KEYS |
| dns_resolution | `supabase/functions/domain-control/index.ts` | SPECIALIZED-EXISTING / NEEDS-KEYS |
| domain_ssl | `supabase/functions/domain-control/index.ts` | SPECIALIZED-EXISTING / NEEDS-KEYS |

### Payment routing boundary

Payments intentionally retain the specialized `payments/registry.ts` router rather than forcing checkout, provider-specific webhook signature protocols, verification and refund semantics into a generic HTTP adapter. It reads Vault-backed runtime credentials through `get_service_provider_runtime_config`, joins the canonical `service_provider_bindings` metadata, and filters enabled, healthy and mode-compatible providers. `process-live-payment` preserves its pending `order_id` contract. `payment-webhook` now resolves the order's exact provider and mode through this same registry, requires the retained Vault credential and webhook secret, verifies the raw-body signature and independently verifies the transaction before calling the existing idempotent domain completion RPCs. The RPCs, not the provider, remain authoritative for wallet credit, contribution completion and ticket fulfillment.

The seven generic adapters and their shared executor are source-complete only. They are not yet registered as callable production workflows in individual business Edge Functions, and configuration keys/response mappings must be populated for a real provider. The DRM adapter requires an explicit DeGame entitlement authorization assertion from its trusted caller; the adapter never performs or substitutes that decision. SMS requires an idempotency header name in runtime settings. Analytics requires a mapped boolean acceptance field and remains fail-closed rather than silently dropping events.

### Contract tests and evidence

- Adapter suite: `supabase/functions/_shared/providers/adapters.test.ts` — source committed; NOT EXECUTED.
- Shared router suite: `supabase/functions/_shared/service-provider-fabric.test.ts` — source committed; NOT EXECUTED in this batch.
- No staging project was supplied. No migration, Edge Function deployment, provider smoke test, secret entry or provider activation occurred.
- No capability is RUNTIME-READY or CERTIFIED based on source commits alone. Existing specialized integrations remain SPECIALIZED-EXISTING and require their own runtime/credential evidence.
