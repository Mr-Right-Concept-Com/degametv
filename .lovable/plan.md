# DeGame native iOS and Android plan

## Decision and verified starting point

**Conditional GO for one Expo client in this project; NO-GO for immediate full/store-release implementation.** Lovable supports adding one Expo + React Native app to an existing newer TanStack Start project in the same repository, retaining the website. The supported location is `expo/`; no conversion, branch or second project is needed. [Lovable mobile documentation](https://docs.lovable.dev/features/mobile-apps)

- Planning began at supplied `ea7d2523687718ba46befaddcdaa272263c28297`; main advanced to `19b512e60c2aedf38338a32ee05911558cd858cd`, changing only package/lock/route-tree files. No Expo artifact exists.
- Web is TanStack Start/Router + Vite/Nitro: 62 page-route components, 76 route files including layouts/catch-all. Preserve its routes, PWA, dependencies and deployment artifact.
- `native/` is an existing Flutter client with catalogue, auth, entitlements, playback, wallet/checkout handoff, secure offline pass snapshots and custom links. Keep it as a reference until Expo parity and explicit cutover; never create competing store listings.
- Only `admin-godmode` has tracked function source, although web/Flutter call many deployed functions. No typed `src/routes/api` exists. Backend source/deployed-contract parity is a Phase 0 gate.
- Public Pages remain deferred contracts, not a storefront API. Follows, memberships and push-device registration are unproven. Never substitute private Studio data or samples.
- The SQL baseline still has failed lint/security gates. No production DDL/history repair is included; schema work waits for migration governance.

## Architecture

```text
Existing TanStack web/PWA ─────────────┐
                                      ├─ typed DeGame API façade → existing domain services → canonical Supabase
New Expo UI (`expo/`) ────────────────┘                                      │
                                                                             └─ Provider Fabric → configured adapters
Flutter (`native/`): unchanged reference; no new backend or store cutover
```

- Use Lovable's single `expo/` artifact with Expo-specific dependencies. Do not alter TanStack routing, convert to a new monorepo or share web UI/router code.
- Add supported Zod operations under `src/routes/api/public/`, generating `expo/lib/api.gen.ts` and `api-contract.json`. Routes are thin, versioned façades over canonical RPCs/functions, not new business workflows.
- Native business data uses this API. Supabase is direct only for Auth and approved private realtime “doorbells” that trigger API refetch; no native table CRUD/RPC/function calls or `postgres_changes` contract coupling.
- Screens depend on DeGame-owned ports. Server vendors use existing registry/bindings/secret references; native platform implementations are isolated adapters with explicit unavailable states.

## Journey map

| Native destination | Canonical contract/source |
|---|---|
| Home, Discover, calendar/search | `/`, `/cinema`, `/live`; published catalogue and lifecycle |
| Event details and checkout | `/movie/$slug`, `/content/$id`, `/cinema/$id`, `/buy/$slug`, `/payment/return`; server quote/status |
| Live/replay room | `/live/watch/$streamId`, `/watch/$watchCode`; existing authorization, heartbeat, geo/expiry/concurrency rules |
| Passes, account, receipts | `/dashboard`, ticket-claim and watch-email contracts; registered and entitled guest recovery |
| Wallet/ledger | Existing personal-wallet activity and Studio earnings APIs; read-only offline snapshots labelled stale |
| Creator/partner Pages | Existing Studio identity where available; public handle/storefront waits for safe `page.resolve_public` |
| Follows/memberships | Canonical relationship/subscription APIs after authorization/billing proof; otherwise visibly unavailable |
| Notifications/settings | Existing event-notification semantics plus device registration, consent and locale/timezone |
| Creator status/context | Existing onboarding, verification, Studio/Page switcher and server-resolved capabilities |

Media upload, KYC capture, RTMP control and Mission Control remain independent web functions in the first release; native UI must not imply they work.

## Authentication and sessions

- Reuse existing Supabase users, roles, RLS and refresh lifecycle. Native/web have separate device sessions for the same identity; no copied browser tokens or second user store.
- Use `@supabase/supabase-js` with PKCE, automatic refresh and a chunked `expo-secure-store` adapter. Test oversized/corrupt sessions, revocation and sign-out cleanup. Never place tokens in AsyncStorage, logs or analytics.
- OAuth/email recovery uses `expo-auth-session`, `expo-web-browser` and registered canonical HTTPS links. Server routes verify with `auth.getClaims()` and use a caller-scoped client; roles/capabilities remain server-resolved.
- Guest playback uses the existing scoped watch-code/email contract. Cached passes never unlock media; every playback start/restart requires fresh online authorization.

## Provider and store-policy contracts

- Define Expo ports for `Purchase`, `Playback`, `PushNotifications`, `Analytics`, `DeepLinks`, `DeviceCapabilities`, `SecureStorage` and `AppDistribution`, implemented under `expo/lib/adapters/`.
- Prove HTTPS/HLS with `expo-video`. Adaptive bitrate, DRM, downloads and anti-capture require provider/device evidence and are not baseline claims.
- For store-required digital tickets/memberships/top-ups, select a billing adapter after Expo/policy proof (candidate `react-native-iap`). Products come from provider configuration; server verification, signed notifications and deduplication fulfil existing orders/tickets/ledger. Client callbacks never mark success.
- Existing browser checkout is used only where store rules permit it; no policy bypass. Unsupported methods remain disabled and explained.
- Push uses existing outbox semantics and revocable user/installation registrations. Tokens are private server data, never logged. Analytics is consent-aware and disabled without configuration; links carry opaque IDs and allow only registered hosts.

## Exact workspace and configuration changes

**Expo:** `expo/app/_layout.tsx`; home/discover/passes/account tabs; dynamic event/watch/page/checkout routes; `expo/components/`; `expo/lib/{supabase,auth,runtime-config}.ts`; `expo/lib/{ports,adapters}/*`; `expo/app.config.ts`, `expo/package.json`, generated brand assets and tests.

**Server/API:** installer-owned `src/lib/api-route.ts`, `api-auth.server.ts`, `supabase-auth-api.server.ts`; `scripts/{api-contract,gen-api}.ts`; `src/lib/api-schemas/*`; façade routes grouped `catalogue`, `events`, `viewer`, `playback`, `checkout`, `pages`, `notifications`, `version`; `src/lib/lovable-api-floor.json` and native version headers for installed-build compatibility.

**Links/release:** `public/.well-known/apple-app-site-association` and `assetlinks.json`; app-config plugins/permissions/associated domains/intent filters; `.github/workflows/native-expo-validate.yml`. Add `expo/eas.json` only if a direct EAS path is deliberately selected; Lovable's supported signing path remains the default.

Install SDK-aligned versions through Expo: `expo-router`, `expo-secure-store`, `expo-auth-session`, `expo-web-browser`, `expo-linking`, `expo-notifications`, `expo-video`, `expo-image`, `expo-network`, `expo-constants`, `expo-application`, `expo-device`, plus `@supabase/supabase-js`, `react-native-url-polyfill`, `@tanstack/react-query`, `zod` and AsyncStorage for non-sensitive cache only. Tests use `jest-expo`, React Native Testing Library and Maestro. Store billing stays conditional.

Only public Supabase URL/publishable key and public API/release configuration use `EXPO_PUBLIC_*`; secrets stay server-side. In-app branding is runtime-driven. Store name/icon/splash/identifiers/version are generated at release from an approved Admin brand/release profile; store asset changes require a binary. Reuse confirmed existing store identities/signing and increment beyond Flutter `1.0.0+1` for an update, not a duplicate listing.

## Phased delivery and gates

1. **Compatibility proof — 0.5–1 day / 4–8 credits**
   - Scaffold on main; prove Quick view, Expo typecheck, web build/Nitro smoke, generated API and token verification with one read-only operation.
   - Inventory/recover canonical function source; record Expo/Flutter coexistence ADR and update queue/NAV_MAP. Stop on web regression, generation or auth failure.
2. **Shell and auth — 2–3 days / 10–18 credits**
   - Tabs, runtime branding, safe areas, loading/error/offline shells; email/OAuth/recovery, secure persistence and sign-out.
   - Pass: same existing user works cross-client; revoked/invalid tokens fail; protected APIs return 401/403; bundles/logs contain no secrets.
3. **Discovery and playback — 3–5 days / 18–30 credits**
   - Real catalogue/event screens, lifecycle, pass validation, live/replay player, heartbeat and recovery.
   - Pass: allowed/denied playback, expiry/refund/concurrency/geo, reconnect and background/resume tests; no offline unlock.
4. **Ticketing/account/creator — 4–7 days / 24–40 credits**
   - Passes/claim/receipts, wallet/ledger, purchase routing; Pages/follows/memberships only when canonical APIs pass.
   - Pass: idempotent purchase-to-pass, refunds/revocation/account linking, ledger reconciliation and Page/role privacy negative tests.
5. **Push and verified links — 2–4 days / 12–24 credits**
   - Device registration/revocation, consent, outbox delivery, inbox, custom scheme, Universal Links/App Links and deferred routes.
   - Pass on physical devices: foreground/background/killed delivery, opt-out/revocation, cold/warm links, unknown-host rejection and web fallback.
6. **Release hardening — 3–5 days / 18–30 credits**
   - Accessibility, permissions, bounded caches, version floor, icons/splash, CI, signing, privacy and store packages.
   - Pass: clean web+Expo checks, contract compatibility, Maestro journeys, two adapter-swap tests, real-device purchase/playback/link/push evidence and reproducible artifacts.

## Quality, migrations and external responsibilities

- Provide skeletons, distinct empty/error/offline states, retry/backoff, foreground refetch and bounded public caching. Do not cache private financial evidence; label stale wallet/pass data. No offline video without separate authorization.
- Support screen readers, dynamic type, contrast, reduced motion, large touch targets, supplied captions and focus management. Request notifications/camera/mic/photos only at point of need; no background-location requirement.
- Reuse outbox, subscriptions, payments and provider bindings first. Possible additive gaps are device/installation registration, generic purchase-transaction linkage and app-release configuration. Confirm live contracts, then propose forward-only migrations with owner-only RLS, service-only token/payment writes and replay evidence; this plan authorizes none.
- Lovable can scaffold, implement native/API adapters, generate contracts, run browser/cloud-simulator checks and produce supported signed builds. Operators supply Apple/Google accounts, App Store Connect API/signing material, Play signing/upload, push credentials, store products, domain association hosting, test identities and provider sandbox/live configuration.
- Store submission/review, privacy declarations and final physical-device certification are manual. Apple/Google account fees are external; eligible personal Play accounts require the documented closed test. Lovable builds consume no credits; agent work and running simulators do.

## Effort, risks and go/no-go

Planning allowance: **15–25 engineering days and roughly 86–150 build credits**, excluding store-review waiting and external fees; this is an estimate, not a Lovable quote. The workspace has **4.00 credits remaining**, constrained rather than zero. Replenish before Phase 0 rather than leaving a partial scaffold.

Primary risks: missing backend source parity; unresolved migration/security baseline; deferred Page/follow/membership contracts; store-policy/receipt reconciliation; Flutter README referencing absent CI; media capability differences; runtime branding versus build-time store assets; and unverified authenticated E2E. Proceed phase-by-phase on main, preserving web and Flutter until every gate has exact-commit ADR-017 evidence.