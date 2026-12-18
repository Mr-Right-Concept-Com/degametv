# DeGame native iOS and Android client plan

## Recommendation and verified starting point

**Conditional GO for an Expo client in this project; NO-GO for immediate feature-complete/store-release implementation.** Lovable supports adding one Expo + React Native app to an existing newer TanStack Start project, in the same project/repository, with the web app retained. The supported location is `expo/`; no web conversion or second project is needed. Add it only from main. [Lovable mobile documentation](https://docs.lovable.dev/features/mobile-apps)

- Planning started at supplied commit `ea7d2523687718ba46befaddcdaa272263c28297`; main advanced to `19b512e60c2aedf38338a32ee05911558cd858cd`, adding package/lock/route-tree changes only. No Expo artifact exists.
- The web app is TanStack Start/Router + Vite/Nitro, with 62 page-route components and 76 route files including layouts/catch-all. Keep its routes, React 18 dependencies, PWA and Nitro artifact unchanged.
- `native/` is an existing tracked Flutter client, not an Expo shell. It already implements catalogue, auth, entitlements, playback, wallet/checkout handoff, secure offline pass snapshots and custom links. Leave it untouched as a compatibility reference until Expo parity and an explicit store-cutover decision; do not operate two store listings.
- Only `admin-godmode` has tracked function source; web/Flutter call many other deployed functions. There is no `src/routes/api` typed mobile API. Backend source/deployed-contract parity is therefore a Phase 0 gate.
- Public Pages are specification/deferred contracts, not a live storefront API. Follows, public memberships and push-device registration are not ready. Do not substitute private Studio records or sample data.
- The active SQL baseline is for local rebuilds; lint/security gates remain failed. No production DDL or history repair belongs to this work until migration governance passes.

## Target architecture

```text
Existing TanStack web/PWA ───────────────┐
                                        ├─ typed DeGame API façade ─ existing domain RPCs/functions ─ canonical Supabase
New Expo native UI (`expo/`) ────────────┘                                      │
                                                                               └─ Provider Fabric → configured adapters
Existing Flutter (`native/`): unchanged reference; no new backend and no store cutover
```

- Use Lovable's single `expo/` artifact with its own Expo-compatible React Native dependencies. Do not convert the repository to a new monorepo, alter TanStack routing, or share web UI/router code.
- Add the supported typed API bridge: Zod operations under `src/routes/api/public/`, generated `expo/lib/api.gen.ts` and `expo/lib/api-contract.json`. These routes are thin versioned façades over canonical domain services/RPCs/functions, never new ticket, payment, wallet, membership or playback logic.
- Native business data goes through that API. Supabase is used directly for Auth and, only where approved, a private realtime “doorbell” that triggers API refetch; no native table CRUD, direct RPC, direct function invocation or `postgres_changes` dependency.
- Keep provider SDKs and wire formats inside adapters. Server integrations use the existing registry/bindings/secret references. Native platform capabilities use DeGame-owned ports; unavailable providers return an explicit disabled state.

## Native journey map

| Native destination | Canonical source and scope |
|---|---|
| Home, Discover, calendar/search | `/`, `/cinema`, `/live`; published catalogue/lifecycle only |
| Event/film details and checkout | `/movie/$slug`, `/content/$id`, `/cinema/$id`, `/buy/$slug`, `/payment/return`; server quotes and confirmed status only |
| Live/replay room | `/live/watch/$streamId`, `/watch/$watchCode`; existing authorization functions, sessions, heartbeat, geo/expiry/concurrency rules |
| My Passes, account, receipts | `/dashboard` and existing ticket-claim/watch-email contracts; registered and entitled guest recovery |
| Wallet/ledger | Existing personal-wallet balances/activity and Studio earnings APIs; stale offline values labelled, no offline mutation |
| Creator/partner Pages | Existing Studio identity where supported; public handle/storefront waits for `page.resolve_public` and safe public projection |
| Follows/memberships | Use canonical relationship/subscription APIs after their authorization and billing contracts pass; otherwise visibly unavailable |
| Notifications/settings | Existing event-notification semantics plus device registration, consent, locale/timezone and deep-link preferences |
| Creator account/status | Existing onboarding, verification, Studio/Page switcher and role capabilities; no client-granted role or verification |

Complex media upload, KYC evidence capture, RTMP control and admin Mission Control remain independent web functions in the first release; native screens must not pretend these are complete.

## Authentication and secure session design

- Reuse the existing Supabase project, users, roles, RLS and refresh lifecycle. Native and web hold separate device sessions for the same identity; do not copy browser tokens or create a second user store.
- Expo Auth uses `@supabase/supabase-js` with PKCE, automatic refresh and a chunked `expo-secure-store` session adapter. Test oversized sessions, corrupted data, revoked refresh tokens and sign-out cleanup; never put tokens in AsyncStorage, logs or analytics.
- OAuth/email recovery uses `expo-auth-session`, `expo-web-browser` and registered canonical HTTPS links. Server API verification uses Supabase `auth.getClaims()` and a caller-scoped client so RLS applies. Roles/capabilities are resolved server-side.
- Guest playback remains scoped to the existing watch-code/email contract. Offline pass metadata is display-only and explicitly stale; every playback start/restart requires fresh online authorization.

## Provider ports and store-policy boundary

- Define Expo-local ports for `Purchase`, `Playback`, `PushNotifications`, `Analytics`, `DeepLinks`, `DeviceCapabilities`, `SecureStorage` and `AppDistribution`. Screens import ports only. Platform implementations live under `expo/lib/adapters/`; server vendor implementations remain in the Provider Fabric.
- Playback starts with HTTPS/HLS capability proof using `expo-video`; adaptive bitrate, DRM, downloads and anti-capture claims require provider/device-specific evidence and are not release promises.
- Digital tickets, memberships and wallet top-ups require an App Store/Google Play policy decision. Where in-app purchase is required, use a store-billing adapter (candidate `react-native-iap`, selected after Expo compatibility proof), store products mapped through provider configuration, server receipt/transaction verification, signed server notifications, deduplication and the existing orders/tickets/ledger. Never mark a purchase complete from a client callback.
- External browser checkout through existing payment orchestration is offered only where store rules permit it; no workaround links or policy bypass. Unsupported methods remain disabled with an explanation.
- Push uses a generic notification port and existing outbox semantics. Device tokens are server-only private registration data, scoped to user/installation/tenant, revocable and never logged. Delivery occurs only with consent and a configured provider.
- Analytics is consent-aware and disabled without a configured adapter. Deep links contain opaque IDs only and accept only registered canonical/release hosts.

## Files, configuration and dependencies

**New Expo surface:** `expo/app/_layout.tsx`; tab routes for home/discover/passes/account; dynamic event/watch/page/checkout routes; `expo/components/`; `expo/lib/{supabase,auth,runtime-config}.ts`; `expo/lib/ports/*`; `expo/lib/adapters/*`; `expo/app.config.ts`, `expo/package.json`, generated brand assets and tests.

**Server contract surface:** supported installer-owned `src/lib/api-route.ts`, `src/lib/api-auth.server.ts`, `src/lib/supabase-auth-api.server.ts`, `scripts/{api-contract,gen-api}.ts`; schemas in `src/lib/api-schemas/`; route façades grouped as `catalogue`, `events`, `viewer`, `playback`, `checkout`, `pages`, `notifications`, `version`; `src/lib/lovable-api-floor.json` and generated native version headers for installed-build compatibility.

**Link/release files:** `public/.well-known/apple-app-site-association` and `assetlinks.json`; `expo/app.config.ts` plugins/permissions/associated domains/intent filters; optional `expo/eas.json` only if a direct EAS path is deliberately selected. Add `.github/workflows/native-expo-validate.yml`; do not recreate the Flutter workflows referenced by stale README text.

Install SDK-aligned versions with Expo's installer: `expo-router`, `expo-secure-store`, `expo-auth-session`, `expo-web-browser`, `expo-linking`, `expo-notifications`, `expo-video`, `expo-image`, `expo-network`, `expo-constants`, `expo-application`, `expo-device`, plus `@supabase/supabase-js`, `react-native-url-polyfill`, `@tanstack/react-query`, `zod` and AsyncStorage for non-sensitive cache only. Use `jest-expo`, React Native Testing Library and Maestro for native tests. Store billing is conditional, not a baseline dependency.

Only public Supabase URL/publishable key and public API/release configuration may use `EXPO_PUBLIC_*`. Secrets stay server-side. In-app branding comes from runtime configuration. Store name/icon/splash/identifiers/version are release-time values generated from an approved Admin brand/release profile; stores require a new binary for those asset changes. Reuse confirmed existing store identities/signing and increment beyond Flutter `1.0.0+1` for an update, rather than creating duplicate listings.

## Phased delivery and acceptance gates

1. **Compatibility proof, 0.5–1 day / 4–8 credits**
   - Scaffold the supported Expo artifact on main; port no features. Prove Quick view, native TypeScript, web build/Nitro smoke, API generation and token verification with one read-only operation.
   - Inventory required deployed functions and recover/verify canonical source before depending on it. Record an Expo/Flutter coexistence ADR and update queue/NAV_MAP. Stop if web regression, API generation or auth verification fails.
2. **Native shell and auth, 2–3 days / 10–18 credits**
   - Tabs, runtime branding, safe areas, loading/error/offline shells; email/OAuth/recovery, secure persistence, role-aware account screen and sign-out.
   - Acceptance: same existing user works on web/native; invalid/revoked tokens fail; protected APIs return 401/403; no secret/token appears in bundles/logs.
3. **Discovery and playback, 3–5 days / 18–30 credits**
   - Real catalogue/event screens, lifecycle, pass validation, native live/replay player, heartbeat and recovery.
   - Acceptance: allowed and denied playback, expiry/refund/concurrency/geo behavior, reconnect and background/resume pass against configured backend; no offline unlock or fabricated playback.
4. **Ticketing, account and creator journeys, 4–7 days / 24–40 credits**
   - Passes/claim/receipts, wallet/ledger, purchase capability routing, public Pages/follows/memberships only as canonical APIs pass.
   - Acceptance: idempotent purchase-to-pass, refund/revocation and account-linking tests; store transactions reconcile to existing ledger; Page/role privacy and negative tests pass.
5. **Push and verified links, 2–4 days / 12–24 credits**
   - Device registration/revocation, consent/preferences, outbox delivery adapter, notification inbox, custom scheme plus Universal Links/App Links and deferred-route handling.
   - Acceptance: physical-device foreground/background/killed delivery, opt-out, revoked token, cold/warm links and unknown-host rejection; web fallback remains functional.
6. **Release hardening, 3–5 days / 18–30 credits**
   - Accessibility, permissions, cache limits, app-version floor, icons/splash, CI, signing, privacy disclosures and store packages.
   - Acceptance: clean web+Expo checks, contract/backward-compatibility tests, Maestro critical journeys, accessibility audit, two adapter-swap tests, real-device playback/purchase/link/push evidence and reproducible release artifacts.

## Quality, migrations and external responsibilities

- Provide skeletons, distinct empty/error/offline states, retry/backoff, foreground refetch and bounded public caching. Cache no private financial evidence; stale wallet/pass data is labelled. No offline video unless separately authorized.
- Support screen readers, dynamic type, contrast, reduced motion, large touch targets, captions where supplied and keyboard/focus behavior. Request notifications/camera/mic/photo access only at the point of need; no background location requirement.
- First reuse existing outbox, subscriptions, payments and provider bindings. Possible additive gaps are device/installation registration, generic purchase-transaction linkage and app-release/version configuration. Confirm against live contracts, then propose forward-only migrations with owner-only RLS, service-only token/payment writes and rollback/replay evidence; no schema change is authorized by this plan.
- Lovable can scaffold, implement native/UI/API adapters, generate contracts, run browser/cloud-simulator checks and produce supported signed builds. External operators must supply Apple/Google accounts, App Store Connect API/signing material, Play signing/upload, push credentials, store products, canonical-domain association hosting, test identities and provider sandbox/live configuration.
- Store submission/review, privacy/data-safety declarations and final physical-device certification remain manual. Apple membership and Google developer registration are external costs; personal Google Play accounts may require the documented closed test. Lovable builds do not consume credits; agent work and running simulators do.

## Effort, risks and decision

Planning allowance: **15–25 engineering days and roughly 86–150 build credits**, excluding store-review waiting and pass-through account fees; this is an estimate, not a Lovable quote. The workspace check shows **4.00 credits remaining**, not zero but insufficient for this programme. Replenish credits before Phase 0; do not spend them on partial feature scaffolding.

Primary risks: missing backend source parity; unresolved migration/security baseline; deferred Page/follow/membership APIs; store-billing policy and receipt reconciliation; untracked Flutter CI versus its README; native playback/DRM capability differences; dynamic branding versus build-time store assets; and unverified authenticated E2E. Proceed only phase-by-phase on main, preserving web and Flutter until each gate has exact-commit ADR-017 evidence.