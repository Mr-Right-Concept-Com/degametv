# DeGame native iOS and Android plan

## Decision and current state

**Conditional GO for one Expo client here; NO-GO for immediate full/store-release implementation.** Lovable supports one Expo + React Native app in an existing newer TanStack Start project and repository, retaining the website. It belongs in `expo/`; no conversion, branch or second project is needed. [Lovable mobile documentation](https://docs.lovable.dev/features/mobile-apps)

- Supplied HEAD was `ea7d2523687718ba46befaddcdaa272263c28297`; main advanced during planning to `19b512e60c2aedf38338a32ee05911558cd858cd` with package/lock/route-tree changes only. No Expo artifact exists.
- Web is TanStack Start/Router + Vite/Nitro with 62 page routes. Preserve its routes, PWA, dependencies and deployment artifact.
- Existing `native/` is a Flutter client with auth, catalogue, entitlements, playback, wallet and deep links. Retain it as a reference until Expo parity and explicit cutover; never create competing store listings.
- Only `admin-godmode` has tracked function source despite many deployed-function consumers; no typed `src/routes/api` exists. Backend source/contract parity is a Phase 0 gate.
- Public Pages are deferred contracts; follows, memberships and push registration are unproven. Do not substitute private Studio data or samples.
- SQL baseline lint/security gates remain failed. No production DDL/history repair is included.

## Architecture

```text
Existing TanStack web/PWA ─────────────┐
                                      ├─ typed DeGame API façade → existing domain services → canonical Supabase
New Expo UI (`expo/`) ────────────────┘                                      │
                                                                             └─ Provider Fabric → configured adapters
Flutter (`native/`): unchanged reference; no new backend or store cutover
```

- Keep Expo dependencies isolated in `expo/`; do not alter TanStack routing, create a new monorepo or share web UI/router code.
- Add supported Zod operations under `src/routes/api/public/`, generating `expo/lib/api.gen.ts` and `api-contract.json`. Routes are versioned façades over canonical RPCs/functions, not new workflows.
- Native business data uses this API. Supabase is direct only for Auth and approved private realtime “doorbells” triggering API refetch; no native CRUD/RPC/function calls or table-shape coupling.
- Screens use DeGame-owned ports. Server vendors use existing registry/bindings/secret references; native platform code is isolated in adapters with explicit unavailable states.

## Journey map

| Native destination | Canonical source/scope |
|---|---|
| Home, Discover, calendar/search | `/`, `/cinema`, `/live`; published catalogue/lifecycle |
| Event details and checkout | `/movie/$slug`, `/content/$id`, `/cinema/$id`, `/buy/$slug`, `/payment/return`; server quote/status |
| Live/replay room | `/live/watch/$streamId`, `/watch/$watchCode`; existing authorization, heartbeat and policy checks |
| Passes, account, receipts | `/dashboard`, ticket-claim/watch-email contracts; registered and guest recovery |
| Wallet/ledger | Existing personal-wallet and Studio earnings APIs; offline values labelled stale |
| Creator/partner Pages | Studio identity where available; storefront waits for safe `page.resolve_public` |
| Follows/memberships | Canonical APIs after authorization/billing proof; otherwise unavailable |
| Notifications/settings | Existing outbox semantics plus device consent, registration and preferences |
| Creator status/context | Existing onboarding, verification, Studio/Page switcher and server capabilities |

Media upload, KYC capture, RTMP control and Mission Control stay on independent web surfaces in release one; native UI must not imply they work.

## Authentication

- Reuse Supabase users, roles, RLS and refresh lifecycle. Native/web hold separate device sessions for one identity; no copied browser tokens or second user store.
- Use `@supabase/supabase-js`, PKCE, automatic refresh and chunked `expo-secure-store`. Test oversized/corrupt sessions, revocation and sign-out. Never put tokens in AsyncStorage, logs or analytics.
- OAuth/recovery uses `expo-auth-session`, `expo-web-browser` and registered canonical HTTPS links. Server routes verify `auth.getClaims()` and use caller-scoped RLS; roles stay server-resolved.
- Guest playback retains the scoped watch-code/email contract. Cached passes never unlock media; every start/restart requires fresh authorization.

## Provider and store-policy contracts

- Define Expo ports for `Purchase`, `Playback`, `PushNotifications`, `Analytics`, `DeepLinks`, `DeviceCapabilities`, `SecureStorage` and `AppDistribution`, implemented under `expo/lib/adapters/`.
- Prove HTTPS/HLS using `expo-video`. Adaptive bitrate, DRM, downloads and anti-capture require provider/device evidence and are not baseline claims.
- For store-required digital goods, select a billing adapter after Expo/policy proof (candidate `react-native-iap`). Products are configured, not coded; server verification, signed notifications and deduplication fulfil existing orders/tickets/ledger. Client callbacks never mark success.
- Existing browser checkout is offered only where store rules permit; unsupported methods are disabled and explained.
- Push uses existing outbox semantics and revocable user/installation registrations; tokens are private server data. Analytics requires consent/configuration. Links carry opaque IDs and allow registered hosts only.

## Workspace and configuration changes

**Expo:** `expo/app/_layout.tsx`; home/discover/passes/account tabs; dynamic event/watch/page/checkout routes; `expo/components/`; `expo/lib/{supabase,auth,runtime-config}.ts`; `expo/lib/{ports,adapters}/*`; `expo/app.config.ts`, `expo/package.json`, generated brand assets and tests.

**Server/API:** installer-owned `src/lib/api-route.ts`, `api-auth.server.ts`, `supabase-auth-api.server.ts`; `scripts/{api-contract,gen-api}.ts`; `src/lib/api-schemas/*`; façade routes `catalogue`, `events`, `viewer`, `playback`, `checkout`, `pages`, `notifications`, `version`; `src/lib/lovable-api-floor.json` and native version headers for installed-build compatibility.

**Links/release:** `public/.well-known/apple-app-site-association` and `assetlinks.json`; app-config plugins/permissions/associated domains/intent filters; `.github/workflows/native-expo-validate.yml`. Add `expo/eas.json` only if direct EAS is deliberately selected; default to Lovable's supported signing path.

Install SDK-aligned versions through Expo: `expo-router`, `expo-secure-store`, `expo-auth-session`, `expo-web-browser`, `expo-linking`, `expo-notifications`, `expo-video`, `expo-image`, `expo-network`, `expo-constants`, `expo-application`, `expo-device`, plus `@supabase/supabase-js`, `react-native-url-polyfill`, `@tanstack/react-query`, `zod` and AsyncStorage for non-sensitive cache only. Tests use `jest-expo`, React Native Testing Library and Maestro. Billing remains conditional.

Only public Supabase URL/publishable key and public API/release configuration use `EXPO_PUBLIC_*`; secrets stay server-side. In-app branding is runtime-driven. Store name/icon/splash/identifiers/version are generated from an approved Admin release profile; asset changes require a binary. Reuse confirmed store identities/signing and increment beyond Flutter `1.0.0+1` for an update, not a duplicate listing.

## Phased delivery and acceptance

1. **Compatibility proof — 0.5–1 day / 4–8 credits**
   - Scaffold on main; prove Quick view, Expo typecheck, web build/Nitro smoke, API generation and token verification with one read-only operation.
   - Inventory/recover canonical function source; record Expo/Flutter ADR and update queue/NAV_MAP. Stop on web regression or auth/API failure.
2. **Shell and auth — 2–3 days / 10–18 credits**
   - Tabs, branding, safe areas, loading/error/offline shells, email/OAuth/recovery and secure sign-out.
   - Pass: existing user works cross-client; revoked tokens fail; protected APIs return 401/403; bundles/logs contain no secrets.
3. **Discovery and playback — 3–5 days / 18–30 credits**
   - Real catalogue/events, lifecycle, pass validation, live/replay player, heartbeat and recovery.
   - Pass: allowed/denied playback, expiry/refund/concurrency/geo, reconnect/background tests; no offline unlock.
4. **Ticketing/account/creator — 4–7 days / 24–40 credits**
   - Passes/claim/receipts, wallet, purchase routing; Pages/follows/memberships only after canonical API gates.
   - Pass: idempotent purchase-to-pass, refund/revocation/account linking, ledger reconciliation and role/privacy negative tests.
5. **Push and verified links — 2–4 days / 12–24 credits**
   - Device registration/revocation, consent, outbox delivery, inbox, custom scheme and Universal/App Links.
   - Pass on physical devices: foreground/background/killed delivery, opt-out, cold/warm links, unknown-host rejection and web fallback.
6. **Release hardening — 3–5 days / 18–30 credits**
   - Accessibility, permissions, bounded caches, version floor, icons/splash, CI, signing, privacy and store packages.
   - Pass: clean web+Expo checks, contract compatibility, Maestro journeys, two adapter-swap tests, real-device purchase/playback/link/push evidence and reproducible artifacts.

## Quality, migrations and external responsibilities

- Provide skeletons, distinct empty/error/offline states, retry/backoff, foreground refetch and bounded public caching. Do not cache private financial evidence; no offline video without separate authorization.
- Support screen readers, dynamic type, contrast, reduced motion, large touch targets, captions and focus management. Request notifications/camera/mic/photos only at point of need; no background location.
- Reuse outbox, subscriptions, payments and provider bindings first. Possible additive gaps: device/installation registration, generic purchase-transaction linkage and app-release configuration. Confirm live contracts, then propose forward-only migrations with owner-only RLS, service-only token/payment writes and replay evidence; none is authorized here.
- Lovable can scaffold, implement native/API adapters, generate contracts, run browser/cloud-simulator checks and produce supported signed builds. Operators supply Apple/Google accounts, signing/API material, Play upload, push credentials, store products, domain association hosting, test identities and provider configuration.
- Store submission/review, privacy declarations and physical-device certification are manual. Apple/Google fees are external; eligible personal Play accounts require closed testing. Lovable builds consume no credits; agent work and running simulators do.

## Effort, risks and decision

Allow **15–25 engineering days and roughly 86–150 build credits**, excluding store review and external fees; this is an estimate, not a Lovable quote. **4.00 workspace credits remain**, constrained rather than zero. Replenish before Phase 0 rather than leaving a partial scaffold.

Primary risks: missing backend source parity; unresolved migration/security baseline; deferred Page/follow/membership APIs; store-policy/receipt reconciliation; Flutter README referencing absent CI; media capability differences; runtime branding versus binary assets; and unverified authenticated E2E. Proceed phase-by-phase on main, preserving web and Flutter until every gate has exact-commit ADR-017 evidence.