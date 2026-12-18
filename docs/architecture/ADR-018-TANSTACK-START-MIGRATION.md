# ADR-018 — TanStack Start and Router as the DeGame frontend runtime

**Status:** Accepted; source migration implemented; release verification in progress  
**Date:** 2026-12-17  
**Scope:** Frontend routing, server rendering, build/runtime and PWA integration only.

## Context

The frontend was a Vite SPA bootstrapped from `index.html` and `src/main.tsx`, with a central React Router route table in `src/App.tsx`. This made the browser application dependent on a client-only shell and left route-level server rendering, typed file routes and a unified server runtime unimplemented.

The founder directed that the entire project be upgraded to TanStack. The migration must preserve every existing route, page, auth guard, feature gate, Supabase integration, ticket/payment/wallet behavior and PWA capability. It must not create a second backend, identity system, financial ledger or provider registry.

## Decision

1. Use **TanStack Start** as the application/server framework and **TanStack Router** as the canonical URL and file-route owner.
2. Use **Vite 8** for the build, **Nitro 3** for the server runtime, and the TanStack Start Vite plugin. Require Node.js `>=22.22.0`.
3. Represent all existing public, viewer, creator, studio and admin URLs as TanStack file routes under `src/routes/`. Root document metadata and CSS belong to `src/routes/__root.tsx`; router registration belongs to `src/router.tsx`.
4. Use the TanStack/Nitro PWA integration and a Workbox service worker. Keep installability and the existing image cache behavior. Do not use an SPA `index.html` navigation fallback.
5. Prerender only the public homepage. Disable link crawling and automatic static route discovery. Protected, authenticated, transaction, ticket, creator and admin routes must remain runtime-rendered and must never be emitted as public static HTML.
6. Configure Vercel for the TanStack Start framework and remove the old catch-all rewrite to `/index.html`.
7. Preserve the existing Supabase browser client, AuthProvider, RuntimeConfigProvider, BrandingProvider, TenantProvider, React Query and page-level authorization/feature-gate behavior. No database, migration, production Supabase or provider configuration changes are part of this decision.
8. A temporary React Router memory compatibility bridge may be used inside TanStack route components while page-level components and guards are incrementally converted. It is not the canonical router and must ultimately be removed, along with `react-router-dom`, once all component navigation/params/search APIs are migrated and verified.

## Consequences and constraints

- All 62 page routes now import their lazy page components directly in their TanStack file-route modules. The duplicate legacy route registry, RoutePage catalog and LegacyRouteBridge have been removed. TanStack owns the incoming request, document rendering, URL and route matching.
- Existing page components and guards use `src/lib/routing/router-compat.tsx` where needed to preserve established call signatures. Its implementation is TanStack Router-backed; there are no direct React Router imports, no `react-router-dom` dependency and no React Router runtime.
- The PWA plugin currently declares Nitro as an optional peer with a prerelease range that npm rejects for the documented Nitro v3 RC. The lockfile workflow uses `--legacy-peer-deps` for this one integration while pinning the compatible Nitro release; the production build and service-worker generation are verified.
- CI prerendering is restricted to `/`. A smoke assertion fails if public static files are emitted for `/admin`, `/dashboard` or `/studio`.
- Vercel deployment remains a separate gate; a successful local/CI Nitro build does not prove a production deployment.

## Verification recorded

- Commit: `da2dd93a762e3e617c9a22ef873478d2825a5bba`.
- GitHub Actions TanStack dependency preflight run `50181023561`: npm lockfile generation, `npm ci`, production build, TypeScript check and production Nitro smoke test all passed.
- The initial smoke test exercised 64 existing route URLs, confirmed SSR HTML responses, verified `/sw.js` and `/manifest.webmanifest`, and asserted that protected route HTML was not prerendered.
- Build output confirmed exactly one prerendered route (the homepage), a generated service worker and manifest.
- No production database operation, migration change, Supabase schema/data change, deployment or provider activation occurred.

## 2026-12-18 implementation follow-up

- Exact main source commit: `790f647e8f6129aaf6a2cf8ecceb5d7d4cb9da85`.
- CI generated 62 direct TanStack file-route components and removed the duplicate page registry, RoutePage catalog and LegacyRouteBridge.
- Direct React Router imports: 0. LegacyRouteBridge references: 0. RoutePage catalog references: 0. `react-router-dom` was removed from the manifest and the lockfile regenerated.
- TanStack preflight run [50187859135](https://github.com/Mr-Right-Concept-Com/degametv/actions/runs/50187859135) passed route generation, audit, npm lockfile regeneration, npm ci, production build, typecheck, 65-route Nitro/PWA smoke and focused Playwright navigation E2E. The E2E run had 1 pass and 4 skips; authenticated viewer/creator/admin journeys were skipped because role credentials were not configured.
- The remaining navigation adapter is TanStack-backed and only preserves established page-component call signatures; it does not import or depend on React Router.
- Vercel production deployment remains blocked: the latest main deployment was CANCELED by the configured Ignored Build Step. No current-SHA READY deployment or production-domain verification exists. No Vercel setting was changed.

## Remaining work

- Configure dedicated viewer, approved-creator and platform-admin E2E credentials in GitHub Secrets and provide a Supabase-backed test deployment URL; execute the authenticated journeys instead of skipping them.
- Resolve the Vercel Ignored Build Step/build trigger, then verify a READY deployment for the current main SHA and run production-domain deep-link/SSR/PWA smoke tests.
- Complete independent T1–T5 and authenticated journey evidence under ADR-017. This ADR does not certify release readiness.


## 2026-12-17 route inventory follow-up

- Added an explicit TanStack /admin/settings/ index route to preserve the former NotFound behavior rather than returning an empty parent layout.
- Exact source SHA `3ebdd5c23ca94f7388d7730d2c8e2a7720ccde8d`; verification run [50181534993](https://github.com/Mr-Right-Concept-Com/degametv/actions/runs/50181534993) passed build, typecheck and 65 SSR route checks with PWA asset and protected-static-output assertions.
