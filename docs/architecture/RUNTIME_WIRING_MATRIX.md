# DeGame Runtime Wiring Matrix

**Audit date:** 2026-12-20  
**Repository:** `Mr-Right-Concept-Com/degametv`  
**Branch:** `main`  
**Baseline:** Batch 9B locked source HEAD `2181fb05a18477da8d1dbc55166659b29433428f`

## Status vocabulary

- **SOURCE-WIRED** — a source-level path exists between the UI/consumer and an Edge Function, RPC or database object.
- **SOURCE-PARTIAL** — some path exists, but an identified prerequisite or downstream contract is missing/incomplete.
- **UNWIRED** — no verified source connection was established.
- **RUNTIME-UNVERIFIED** — no successful deployed/runtime/device evidence was collected in this audit.
- **BLOCKED-MIGRATION** — required schema migration is not present in the inspected live catalog / ledger evidence.
- **PROVIDER-UNWIRED** — capability adapter exists but no verified caller invokes it.

A source-level row is not proof of deployment, successful live behavior, provider health, or native-device operation.

## Viewer

| Experience | Frontend/source entry | Edge Function / RPC | Database contract | Provider capability | Status |
|---|---|---|---|---|---|
| Browse / discovery | Discovery and event listing surfaces | Existing listing/query paths | Existing published event/content relations | Media delivery as configured | SOURCE-WIRED; RUNTIME-UNVERIFIED |
| Ticket checkout | `src/pages/BuyTicket.tsx` | `process-payment`, `process-live-payment` | Ticket, screening, payment-order and reservation relations | Payment provider fabric; provider activation is separately controlled | SOURCE-WIRED; RUNTIME-UNVERIFIED |
| Seat inventory / hold | `BuyTicket.tsx` seat selection | `public_screening_seats`, `reserve_screening_seat`, `release_screening_seat_hold` | `screening_seats`, `screening_seat_reservations` | None | SOURCE-PARTIAL; BLOCKED-MIGRATION for the public seat view/release contract |
| Payment return | `src/pages/PaymentReturn.tsx` | `payment-status` | Payment orders / transaction records | Selected payment adapter | SOURCE-WIRED; RUNTIME-UNVERIFIED |
| Provider webhook | Provider callback | `payment-webhook` | Payment order and transaction records; domain completion RPCs | Vault-backed payment registry/adapters | SOURCE-WIRED; RUNTIME-UNVERIFIED; webhook deployment parity not certified |
| Guest payment claim | `src/pages/LiveGuestClaim.tsx` | Guest claim handler/RPC | Guest payment orders and entitlement ownership | Payment fabric | SOURCE-WIRED; RUNTIME-UNVERIFIED |
| My tickets / passes | Viewer ticket wallet surfaces | Ticket/entitlement query paths | Ticket, order and entitlement relations | None | SOURCE-WIRED; RUNTIME-UNVERIFIED |
| VOD playback | `src/pages/WatchMovie.tsx` | `validate-watch-code`, `get-playback-url` | Content, access-code and entitlement relations | Media delivery; dedicated CDN and DRM adapters have no verified callers | SOURCE-WIRED; PROVIDER-UNWIRED for CDN/DRM; RUNTIME-UNVERIFIED |
| Live playback | `src/pages/LiveWatch.tsx` | `authorize-live-playback`, playback functions | Live room/session and entitlement relations | Live streaming/media delivery | SOURCE-WIRED; RUNTIME-UNVERIFIED |
| Live chat / polls | Live watch surfaces | Existing chat/poll data paths | Live chat and poll relations | Realtime transport | SOURCE-WIRED at source level; RUNTIME-UNVERIFIED |
| Membership | `src/pages/StudioMembership.tsx` / viewer membership surfaces | Subscription and membership functions | Membership/subscription relations | Payment capability | SOURCE-WIRED; RUNTIME-UNVERIFIED |
| Currency conversion | Currency display/conversion consumers | `convert-currency` | `platform_fx_rate_cache`, `service_provider_bindings`, Vault secret lookup | Legacy FX routing; dedicated `fx.ts` adapter is not called | SOURCE-WIRED through legacy path; PROVIDER-UNWIRED for dedicated adapter |

## Creator / Studio

| Experience | Frontend/source entry | Edge Function / RPC | Database contract | Provider capability | Status |
|---|---|---|---|---|---|
| Creator onboarding | `src/pages/CreatorOnboarding.tsx` | `creator-onboarding` | Creator profile/onboarding relations | Identity capability where configured | SOURCE-WIRED; RUNTIME-UNVERIFIED |
| Creator verification | Creator/admin verification surfaces | `admin-creator-verification` | Creator verification records | Identity / bank verification as configured | SOURCE-WIRED; RUNTIME-UNVERIFIED |
| Content publishing | Studio publishing surfaces | Creator publishing functions | Content, review and publishing relations | Storage / media | SOURCE-WIRED; RUNTIME-UNVERIFIED |
| Live event setup | `src/pages/StudioLive.tsx` | `media-provider-control` | Live event/session records | Live streaming provider fabric | SOURCE-WIRED; RUNTIME-UNVERIFIED |
| Studio control room | Studio live control surfaces | Media/live control functions | Live session and event records | Live streaming / media ingest | SOURCE-WIRED; RUNTIME-UNVERIFIED |
| Organization Page | `src/pages/StudioOrganizationPage.tsx` | Canonical Pages contract | `pages`, `page_members`, `follows` | None | SOURCE-PARTIAL; BLOCKED-MIGRATION — these objects were absent in the targeted live catalog probe |
| Team / RBAC | `src/pages/StudioTeam.tsx` | Creator permission helpers/RPCs | Team membership and permission relations | None | SOURCE-WIRED; RUNTIME-UNVERIFIED |
| Earnings | `src/pages/StudioEarnings.tsx` | Wallet/settlement RPCs | Wallet, ledger and settlement relations | Payment/settlement | SOURCE-WIRED; RUNTIME-UNVERIFIED |
| Membership management | Studio membership controls | Subscription/membership functions | Membership/subscription relations | Payment capability | SOURCE-WIRED; RUNTIME-UNVERIFIED |
| Creator analytics | Creator analytics surface | `creator-analytics` | First-party analytics relations | Dedicated external analytics adapter is not called | SOURCE-WIRED for first-party reads; PROVIDER-UNWIRED for external ingestion |

## Admin / Platform Operations

| Experience | Frontend/source entry | Edge Function / RPC | Database contract | Provider capability | Status |
|---|---|---|---|---|---|
| Provider registry | `src/components/admin/ProviderRegistryPanel.tsx` | `admin-provider-control` and provider-fabric RPCs | `service_provider_bindings`, Vault-backed secret references | Capability registry and provider adapters | SOURCE-WIRED; RUNTIME-UNVERIFIED |
| Payment provider administration | Provider registry/admin payment surfaces | Payment provider control functions | `payment_provider_configs`, `service_provider_bindings` | Payment adapters | SOURCE-WIRED; activation remains explicitly gated |
| Branding controls | Admin branding surfaces | Branding/control-plane functions | `platform_branding_registry` | None | SOURCE-WIRED at object-presence level; full schema equivalence/runtime unverified |
| Feature / release controls | Admin platform controls | Release/control-plane functions | `platform_feature_controls`, `platform_release_rollouts`, `platform_release_observations`, `platform_release_audit` | None | SOURCE-WIRED at object-presence level; full schema equivalence/runtime unverified |
| Creator verification admin | Admin verification surfaces | `admin-creator-verification` | Creator verification relations | Identity / bank verification | SOURCE-WIRED; RUNTIME-UNVERIFIED |
| Payout administration | Admin payouts surface | `admin-payouts` | Payout/ledger relations | Payout provider path | SOURCE-WIRED; RUNTIME-UNVERIFIED |
| Admin analytics | Admin analytics surface | `admin-analytics-overview` | First-party analytics relations | Dedicated external analytics adapter is not called | SOURCE-WIRED for first-party reads; PROVIDER-UNWIRED for external ingestion |

## Expo / Flutter native

| Experience | Frontend/source entry | Edge Function / RPC | Database contract | Provider capability | Status |
|---|---|---|---|---|---|
| Native checkout | Expo/Flutter ticket purchase entry points | Existing payment Edge Functions | Payment orders, tickets, entitlements | Payment fabric | SOURCE-PARTIAL; native-device checkout and deep-link return not verified |
| Deep links / account lifecycle | Expo and Flutter app configuration | Auth/session and payment-return paths | User/account and entitlement relations | Push/deep-link platform services | SOURCE-PARTIAL; physical-device lifecycle not verified |
| Push registration | Native notification registration flow | Push registration/delivery path | Device registration/token relations | Dedicated `push.ts` adapter | PROVIDER-UNWIRED; no verified adapter caller |
| Push delivery | Notification dispatch | `dispatch-event-notifications` and related delivery path | Notification records | Dedicated `push.ts` adapter | SOURCE-PARTIAL; adapter caller and delivery evidence absent |
| OTA update configuration | Native release configuration | Release/control-plane config | Platform release controls | DeGame-controlled OTA runtime | SOURCE-PARTIAL; end-to-end update/rollback not device-certified |
| Playback | Native player surfaces | Playback authorization and URL functions | Live/VOD entitlement relations | Media delivery | SOURCE-PARTIAL; native runtime/device verification absent |

## Seven provider adapters

All seven dedicated adapters are source-present but not invoked by a verified caller in the inspected repository search:

| Capability | Adapter | Status |
|---|---|---|
| FX | `providers/fx.ts` | PROVIDER-UNWIRED — legacy `convert-currency` implementation remains separate |
| CDN | `providers/cdn.ts` | PROVIDER-UNWIRED |
| DRM | `providers/drm.ts` | PROVIDER-UNWIRED |
| SMS | `providers/sms.ts` | PROVIDER-UNWIRED |
| Push | `providers/push.ts` | PROVIDER-UNWIRED |
| Geolocation | `providers/geolocation.ts` | PROVIDER-UNWIRED |
| Analytics | `providers/analytics.ts` | PROVIDER-UNWIRED |

See `docs/architecture/PROVIDER_ADAPTER_WIRING_AUDIT_20261220.md` for the caller search and wiring decisions.

## Database and runtime evidence boundary

Read-only catalog observations from the Batch 9B audit:

- `pages`, `page_members`, `follows` were absent.
- `public_screening_seats`, `is_screening_seat_available(uuid,uuid)`, `release_screening_seat_hold(uuid)`, and `confirm_live_payment_seat_hold()` were absent.
- `screening_seats` and `screening_seat_reservations` were present.
- `service_provider_bindings`, `payment_provider_configs`, branding and platform release-control objects were present.
- `authorize_screening_ticket_playback(uuid,text,text,text)` was present.
- Seven of the 18 repository migration versions were found in the migration ledger.

These observations do not prove complete column, constraint, trigger, policy, grant, function-body or deployment equivalence. No production DDL/DML, migration apply, Edge Function deployment, provider activation, secret change, payment, refund, payout or device operation was performed.

## Release disposition

**NO-GO for production release certification.** The Pages/follow schema and seat-hold contract remain migration blockers in the inspected live catalog. The seven dedicated adapters remain uncalled. Deployed Edge Function parity, provider sandbox operations, authenticated/anonymous RLS tests, checkout/webhook idempotency, native device checkout, push delivery and OTA rollback still require staging/runtime evidence.

Production remains read-only until an explicit migration/deployment approval is granted.


## Batch 11 — live schema and runtime wiring status (2026-12-20)

This section supersedes the earlier Batch 9B read-only observations.

### Live database contracts

| Domain | Live status | Evidence |
|---|---|---|
| Pages / Page members / follows | LIVE-APPLIED | Three tables exist; RLS enabled; nine policies; owner membership, last-owner and studio-owner triggers verified. |
| Seat inventory / holds | LIVE-APPLIED | Public seat inventory view, availability/release routines and live payment-order guard verified; broad authenticated read policy replaced. |
| Payment provider fabric | LIVE-APPLIED | Canonical bindings, public catalog, routing RPC and synchronization trigger present. |
| Platform branding / capabilities | LIVE-APPLIED | Capability and role-capability tables populated; four branding function bodies match migration source. |
| CI/test environment control plane | LIVE-APPLIED | Test environment table with FORCE RLS; five function bodies match migration source. |
| Payment sandbox / wallet / playback privileges | LIVE-APPLIED | Approved migrations applied; authenticated playback EXECUTE verified; targeted service-role guards reconciled. |
| Media pipeline capabilities | LIVE-APPLIED | Registry supports `media_storage`, `media_scanner`, and `media_transcoder`; provider control validates operation endpoints. |
| Push registry / outbox | LIVE-APPLIED | Private device table, durable outbox, per-device attempt ledger, enqueue trigger and cron schedule exist. |

All 25 incremental migration files are recorded at their exact repository versions. The baseline schema snapshot remains baseline-only and was not replayed.

### Provider adapter callers

| Capability | Runtime owner | Status |
|---|---|---|
| FX | `convert-currency` → `getFxQuote` | Source wired and deployed (v467); no enabled FX binding, so fail-closed 503 until configured. |
| CDN | `get-playback-url` → `executeCdnOperation` | Optional signed-URL integration deployed (v478); no CDN binding. |
| DRM | `get-playback-url` → `requestDrmLicense` | Entitlement-checked optional/required license integration deployed (v478); no DRM binding. |
| Push | Native registration → push outbox → `dispatch-push-notifications` | Deployed; one-minute cron active. No push provider or registered device, so no delivery yet. |
| SMS | Provider control only | No caller; verified phone and explicit consent contract still required. |
| Geolocation | Trusted request country header | No external provider caller; privacy/retention decision required before sending IP to a provider. |
| External analytics | First-party analytics read paths | No external ingestion caller; consent and event-outbox contract required. |

### Deployment and runtime boundary

- 57 Edge Functions are active in the live project.
- Updated functions: `convert-currency` v467, `get-playback-url` v478, `admin-provider-control` v427, `register-push-device` v4, and `dispatch-push-notifications` v1.
- The push cron job is active and recent executions succeeded with an empty queue.
- No payment, email, FX, media, CDN/DRM, push, SMS, geolocation or external analytics provider is enabled for live operations.
- The migration replay workflow is manual-dispatch only to prevent every direct-main commit from launching a costly full replay.
- Playback, checkout, webhook, email, media, push, OTA and native device paths still require provider configuration and real sandbox/device tests. The full Deno type-check was not rerun after the final type fixes.

**Release disposition:** database migrations are reconciled; provider/native/runtime certification remains incomplete. Do not describe disabled provider paths as operational.


## Batch 12 — provider runtime readiness (2026-12-20)

| Registered binding | Sandbox probe | Runtime config | Enablement |
|---|---|---|---|
| Paystack | HTTP 401 invalid test key | Health, checkout, verify, refund and webhook mappings present | Disabled / unhealthy |
| Stripe | HTTP 401 | Health, Checkout Session, verification, refund and Stripe signature mappings present | Disabled / unhealthy |
| Flutterwave | HTTP 401 invalid test key | Balance health, hosted checkout, verify-by-reference `tx_ref`, refund and `verif-hash` mappings present | Disabled / unhealthy |
| Resend | HTTP 400 invalid test key | Domain health and email send endpoint mappings present | Disabled / unhealthy |
| Mobile Money | Not testable | No test secret, base URL or actual vendor-specific endpoint contract | Disabled / unconfigured |

The four probes were GET-only and used test Vault references. No test secret was exposed or changed. No charge, refund, payout, email or other delivery operation was created.

The provider admin test path now refuses live-mode bindings and selects only test Vault credentials. Vendor health response contracts are configured per binding rather than hard-coded into the product runtime. The provider registry remains the runtime source of truth.

All five registered bindings remain disabled; zero are live. Seventeen other provider capability families have no binding yet. The manual release gate now includes provider health and payment protocol contract tests, but the gate has not yet run.

**Important:** current credentials are rejected, so the provider fabric is configuration-ready but not operationally certified. Existing adapter switches are runtime configuration changes without frontend rebuild; adding a new vendor protocol still requires an adapter implementation and backend deployment.
