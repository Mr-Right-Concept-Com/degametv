# Provider Adapter Wiring Audit — 2026-12-20

## Scope

Audited the seven dedicated adapters under `supabase/functions/_shared/providers/` at the Batch 9B source baseline. This is a repository source audit, not a deployed-runtime certification. The adapters are provider-neutral and consume the shared service-provider runtime configuration; no vendor endpoint or credential is hardcoded in these adapter files.

## Results

| Adapter | Export | Candidate owning path | Verified direct caller | Result |
|---|---|---|---|---|
| FX | `getFxQuote` | `supabase/functions/convert-currency/index.ts` | None found by repository code search | `UNWIRED-NO-CALLER` — existing FX endpoint has a legacy inline binding/fetch implementation; do not claim the new adapter is connected. Consolidation needs a separate tested change. |
| CDN | `executeCdnOperation` | Media delivery / provider control | None found by repository code search | `UNWIRED-NO-CALLER` — no verified caller currently owns purge or signed-URL operations through this adapter. |
| DRM | `requestDrmLicense` | Playback authorization | None found by repository code search | `UNWIRED-NO-CALLER` — playback authorization exists, but no verified entitlement-checked DRM-license caller was found. |
| SMS | `sendSms` | `supabase/functions/dispatch-event-notifications/index.ts` | None found by repository code search | `UNWIRED-NO-CALLER` — notification dispatch exists; no verified SMS adapter invocation was found. |
| Push | `sendPush` | Native push delivery | None found by repository code search | `UNWIRED-NO-CALLER` — no verified caller connects device registration/delivery to this adapter. |
| Geolocation | `locateIp` | Existing `cf-ipcountry` request-header handling | None found by repository code search | `UNWIRED-NO-CALLER` — country-header handling is not equivalent to provider-backed IP lookup. |
| Analytics | `ingestAnalyticsEvent` | `admin-analytics-overview`, `creator-analytics` | None found by repository code search | `UNWIRED-NO-CALLER` — first-party analytics read paths exist; no verified external analytics ingestion caller was found. |

## Evidence and interpretation

- All seven adapter source files were fetched from the repository and their exports inspected.
- A repository-wide GitHub code search for each exported function name returned no matches. No adapter invocation was found in the candidate owning paths during the focused source review.
- The existing `convert-currency` function contains a legacy FX provider-routing/fetch path using `service_provider_bindings`, Vault-backed credentials, a cache and configured response paths. It does not invoke `getFxQuote`.
- Existing media, notification, analytics, and geolocation-related code must not be treated as adapter wiring merely because the capability domain is similar.
- Adapter files are source-complete markers awaiting runtime evidence; their presence does not prove provider credentials, provider health, successful network calls, delivery, or production deployment.

## Wiring decision

No adapter was connected in this audit. This is deliberate: each candidate needs a confirmed contract owner, idempotency/authorization behavior, error mapping, observability, test coverage and staging evidence before changing runtime paths. In particular, DRM must only run after DeGame entitlement/ownership authorization; geolocation must honor consent and retention policy; SMS/push require delivery identity and retry semantics; analytics requires privacy/consent and event-governance controls.

## Verification status

- Source inspection: completed for the seven adapters and identified candidate paths.
- Direct caller search: no matches for the seven exported function names.
- Unit tests: not executed in this audit.
- Provider sandbox calls: not executed.
- Staging or production deployment: not performed.
- Production DB, secrets, provider enablement and live traffic: unchanged.

**Disposition:** all seven adapters remain `UNWIRED-NO-CALLER` until a verified caller is implemented and tested. Do not report any of these capabilities as operational solely because the adapter source exists.


## Batch 11 — updated wiring and deployment status

This section supersedes the original `UNWIRED-NO-CALLER` disposition where a caller was subsequently implemented.

| Adapter | Current caller / control path | Source and deployment status | Live operational status |
|---|---|---|---|
| FX | `convert-currency` invokes `getFxQuote` using the Vault-backed service-provider runtime config and existing FX cache. | Wired; Edge Function deployed (version 467). | No active `fx_rates` binding. Endpoint fails closed with 503 until a healthy provider is configured. |
| CDN | `get-playback-url` optionally invokes `executeCdnOperation(..., "signed_url")` after ticket/session authorization. It validates HTTPS, configured delivery-origin allowlist and expiry bounds. | Wired; Edge Function deployed (version 478). Admin provider control now requires the matching `signed_url` endpoint. | No active CDN binding; current video-delivery URL remains the path when CDN is not required. |
| DRM | `get-playback-url` optionally invokes `requestDrmLicense` only after entitlement and playback-session authorization. Required DRM metadata fails closed when no healthy DRM provider exists. | Wired; Edge Function deployed (version 478). | No active DRM binding and no DRM-required content was runtime-tested. |
| Push | `register-push-device`, `user_push_devices`, `push_delivery_outbox`, per-device attempts, `dispatch-push-notifications`, and the event-notification enqueue trigger. | Wired and deployed. The worker is scheduled every minute and its recent cron runs succeeded. Push dispatch requires a configured idempotency header. | No push provider binding and no registered devices; no real push has been sent. Native token registration requires a built device app with APNs/FCM credentials. |
| SMS | Admin provider control validates the adapter's `send` operation and requires an idempotency header. | Provider control is wired; no business caller. | Not operational. A verified phone-number and explicit SMS-consent contract is still required. |
| Geolocation | Existing playback/country rules continue to use the trusted request country header. | No external adapter caller added. | Not wired to an external provider. IP data is not sent to a third party without a privacy/retention contract. |
| Analytics | First-party analytics read paths remain in place. | No external adapter caller added. | Not wired to an external provider. Consent, event governance and an idempotent ingestion outbox are still required. |

### Media pipeline capability registry

The provider registry, shared capability type, and admin provider control now recognize `media_storage`, `media_scanner`, and `media_transcoder`. Admin configuration validates the required operation endpoints and prevents disabling/removing these bindings while media jobs are active. No media provider bindings or credentials are configured, so the media worker can idle safely but cannot process real uploads until these services are configured and health-tested.

### Runtime and safety evidence

- 57 Edge Functions are currently deployed and active.
- Updated FX, playback, provider-control, push-registration and push-dispatch functions deployed successfully.
- The push worker's one-minute cron schedule is active; recent executions returned successfully with an empty queue.
- The provider registry contains no enabled operational bindings for payments, email, FX, media, CDN/DRM, push, SMS, geolocation or external analytics.
- No provider was enabled, no live payment/refund/payout was executed, and no provider credential was changed.
- The previous full Deno type-check failed on playback-expiry narrowing and optional runtime environment values. Those source issues were corrected; the full type-check was not rerun.
- No real provider sandbox call, push delivery, SMS delivery, external analytics ingestion, or native-device test was performed.

**Current disposition:** FX, CDN, DRM and push now have real source-level callers and deployed control paths. Only FX has a deployed caller that can run without optional playback metadata; all four remain externally non-operational until their provider bindings and credentials are configured and tested. SMS, geolocation and external analytics remain intentionally unwired pending their identity/consent contracts.


## Batch 12 — provider sandbox certification findings

- Provider Admin sandbox test now refuses live-mode bindings and resolves only the test Vault credential. The deployed `admin-provider-control` is v435 with JWT verification enabled and an in-handler super-admin check.
- Provider health probes accept explicit per-vendor response matchers while remaining HTTPS, GET-only, same-origin, redirect-blocked and timeout-bounded.
- Four read-only sandbox probes were executed using the existing test Vault references:
  - Paystack `GET /balance`: HTTP 401 invalid key.
  - Stripe `GET /v1/account`: HTTP 401.
  - Flutterwave `GET /v3/balances`: HTTP 401 invalid authorization key.
  - Resend `GET /domains`: HTTP 400 invalid API key.
- All four bindings are recorded unhealthy. All remain disabled and `is_live=false`. No credential was changed.
- The generic Mobile Money binding has no test credential, base URL or vendor-specific endpoint contract.
- Paystack SHA-512 signature alias handling was fixed and the payment adapter factory now shares the configured vendor health matcher.
- Flutterwave verification is configured against the documented `verify_by_reference?tx_ref=...` contract.
- Updated live functions: `admin-provider-control` v435, `payment-webhook` v469, `payment-status` v462, `process-live-payment` v431.
- New provider Deno suites are in the manual release gate but have not yet been executed. No checkout/refund/email/SMS/push/media/AI business operation was sandbox-tested because the current test credentials are invalid or absent.

**Disposition:** provider selection and endpoint mapping are runtime-configurable without frontend rebuild. No currently registered vendor is certified operational until its valid test credentials and operation-level sandbox tests pass.
