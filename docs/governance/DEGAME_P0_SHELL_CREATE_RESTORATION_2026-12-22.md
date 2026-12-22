# DeGame P0 Shell and Draft-First Create Restoration

**Date:** 2026-12-22  
**Base:** `81fa9a35e7ec8a1df1a0f577287a84a64521c483`  
**Branch:** `main`  
**Database:** Supabase `dxijsbbdtwtbwdaajiyn` (read-only during this task)

## Implemented in source

- Added a persistent public application shell at the TanStack root route. Route changes between public destinations retain the same `MainLayout` instance; page-level `MainLayout` wrappers become transparent inside the persistent shell.
- Added a persistent Studio parent shell beneath `ProtectedCreatorRoute`. Existing page-level `StudioLayout` wrappers become transparent while the Studio parent remains mounted.
- Kept `/studio`, auth, admin, checkout and payment-return routes out of the public viewer shell.
- Added `.env.production` with `VITE_AUTH_CALLBACK_ORIGIN=https://degametv.com`. The production build output contains the configured public origin; deployed Supabase Auth allowlist and actual live email journey were not changed or certified.
- Removed the legacy Screener URL field from the Create UI, schema, form state, validation payload and creator submission payload.
- Split Create submission intent into explicit **Save draft** and **Publish** actions. Save draft persists the `create_creator_submission` draft, rights declaration and media attachment, then returns before invoking `create_creator_screening` or `publish_creator_content`. Only the explicit Publish action can enter the existing publishing path.
- Fixed a strict-null TypeScript issue in `ProtectedCreatorRoute` so the full application typecheck succeeds.

## Verification evidence

- `npm ci`: PASS (475 packages installed; npm reported 3 dependency advisories: 2 moderate, 1 high).
- `npm run typecheck`: PASS.
- `npm run build`: PASS.
- Callback regression: 6 passed, 0 failed (`npx tsx --test tests/unit/auth-redirect.test.ts`).
- Node unit/platform/portability/Worker suite: 86 passed, 0 failed (`tests`, `src/server/platform`, `src/worker`).
- Supabase Edge shared Deno suite: 61 passed, 0 failed (`npx deno test --allow-read=supabase/functions supabase/functions/_shared`).
- Wrangler dry-run: PASS (`npx wrangler deploy --dry-run --config wrangler.degame.jsonc`). No deployment was performed.
- Live HTTP smoke: `GET https://degametv.com/` returned 200; unauthenticated `GET /api/me/profile` returned 401. Unauthenticated `/api/discovery/events` also returned 401; authenticated response projection was not tested.
- `npm run test:start:smoke`: BLOCKED/FAIL — the generated Cloudflare-targeted Nitro server imports the `cloudflare:` scheme, which Node's default ESM loader cannot load. This is a runner/runtime mismatch; it is not a passed route smoke test.

## Database and release safety

- No SQL, DDL, function, migration, Auth setting, user, payment or production data mutation was performed.
- `create_creator_screening` remains unchanged on the live database. Its existing behavior (published screening plus automatic `publish_creator_content` for draft content) is now reachable only from the explicit Publish action in the frontend.
- A separate proposed SQL patch is pending product/DB review. It should make screening creation draft-only and add an owner/approved-creator-gated `publish_creator_screening` RPC that publishes the content (when still draft) and then transitions the screening to published. Do not apply until reviewed and approved.
- Supabase Auth redirect allowlist and the deployed Cloudflare frontend's current callback bundle remain unverified; `.env.production` affects the next build only.
- Public LIVE remains NO-GO. Paystack remains disabled. AEELATO and `degame-objects` were not modified.
