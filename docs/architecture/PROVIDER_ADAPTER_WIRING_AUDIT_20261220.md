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
