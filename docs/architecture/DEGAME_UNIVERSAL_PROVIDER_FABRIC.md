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
