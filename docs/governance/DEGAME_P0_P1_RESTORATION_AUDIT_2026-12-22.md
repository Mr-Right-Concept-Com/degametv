# DeGame P0/P1 Restoration — Evidence Audit

**Date:** 2026-12-22  
**Repository:** `Mr-Right-Concept-Com/degametv`  
**Branch:** `main`  
**Audited source HEAD:** `bfac8449b16a9fa4e48469a403cbb3df4b943210`  
**Live database:** Supabase project `dxijsbbdtwtbwdaajiyn` only  
**Disposition:** READ-ONLY AUDIT; implementation verification BLOCKED by missing mounted checkout/runtime.

## Hard locks observed

- Supabase project `dxijsbbdtwtbwdaajiyn` reports `ACTIVE_HEALTHY`.
- Supabase Auth remains the DeGame identity system. AeeID is not part of DeGame.
- No database schema changes, migration writes, Auth setting changes, payments, or data mutations were performed.
- No branches or PRs were created.
- No Cloudflare deploy or Worker configuration mutation was performed.
- Paystack activation and Public LIVE remain NO-GO.
- The Cloudflare `degame-objects` R2 bucket was inspected as an existing binding only; it was not modified.

## 1. Auth callback origin

Source read-back confirms `src/lib/auth-redirect.ts` and call sites in `src/pages/Auth.tsx` and `src/hooks/useAuth.tsx` now require `VITE_AUTH_CALLBACK_ORIGIN` on deployed hosts and permit current-origin fallback only on localhost. Callback regression tests exist at `tests/unit/auth-redirect.test.ts`.

**Not verified:** the actual build-time environment value for the deployed `degame-site` asset bundle, Supabase Auth redirect allowlist/site URL, signup/resend/recovery email journeys, or absence of all Vercel Access/deployment-protection redirects. Cloudflare Worker settings do not expose Vite build-time variables; no Supabase Auth configuration-read action is available in the connected Supabase tools. The live callback must not be marked PASS.

The public Cloudflare custom domains are configured on the deployed `degame-site` Worker: `degametv.com` and `www.degametv.com`. The deployed Worker architecture card was read successfully. This confirms configured Worker domains, not successful browser rendering or callback execution.

## 2. Routing and onboarding source findings

- `src/routes/__root.tsx` renders providers, `ReleaseDomainRouter`, and `Outlet`; it does not supply a persistent viewer application shell.
- `src/routes/index.tsx`, `src/routes/start.tsx`, and `src/routes/auth.tsx` each define their own lazy/Suspense loading fallback.
- `src/routes/studio/route.tsx` only wraps the outlet with `ProtectedCreatorRoute`; it does not mount a persistent `StudioLayout`.
- `src/components/layout/MainLayout.tsx` is mounted from individual page components (including Home), rather than a shared route parent.
- `src/pages/Start.tsx` contains all five established progressive destinations: Watch, Make films, Broadcast live, Host events, Build an organization.
- Onboarding profile/interests/notification progress is currently stored in localStorage. The display name is synced to `profiles`; interests and notification choices are explicitly described in the UI as device-local pending an account-preference contract. This is not durable cross-device onboarding progress.

**Disposition:** five journey choices exist, but persistent shared shell and server-backed onboarding progress are not demonstrated by the current source.

## 3. Create and publishing contract — P0 confirmed

Source inspection of `src/pages/studio/StudioSubmit.tsx` confirms:
- The UI still exposes an optional `Screener URL` field and sends `screener_url` in the creator submission payload.
- The main submit button is labelled `Save draft / Publish`, not two distinct explicit actions.
- The handler creates content through `create_creator_submission`, then invokes `create_creator_screening` for live/premiere flows.
- It then marks the content/event published in the UI based on the RPC response.

Read-only live database inspection of `public.create_creator_screening` confirms it inserts a screening with `status='published'` and `lifecycle='upcoming'`; if the content is draft, it calls `public.publish_creator_content` and returns `status='published'`. This is a real server-side publication transition, not merely a cosmetic UI state.

The live `create_creator_submission` function creates `public.content` with `status='draft'`. The separate `publish_creator_content` RPC enforces approved creator role, required poster/master media and other publication checks. Therefore, draft creation is available, but the current UI/handler does not provide a clean independent Save Draft action for the premiere/live branch.

**No DDL or function replacement was applied.** Reconcile the draft-first contract before altering this function or the frontend publication flow.

## 4. Migration reconciliation — read-only

The live `supabase_migrations.schema_migrations` relation exposes `version`, `name`, `statements`, `rollback`, `created_by`, and `idempotency_key`; it has no checksum column. A cryptographic local-vs-remote checksum comparison cannot be honestly reported from the live migration ledger alone.

Seven of the eight requested migration names are present in the live ledger at these versions:
- `20261118051438` — `creator_screening_draft_creation`
- `20261118051850` — `creator_direct_publishing_for_approved_accounts`
- `20261118052114` — `country_aware_video_liveness_identity_submission`
- `20261118052220` — `vault_backed_business_verification_submission`
- `20261118052256` — `secure_kyb_storage_and_identity_name_match`
- `20261118120106` — `grant_authenticated_studio_account_access`
- `20261118130756` — `secure_studio_account_submission_rpc`

**Name/version drift:** the repository archive contains `20261118231500_creator_self_publish_content_creation.sql`, but that exact migration name is not present in the live ledger. The live ledger instead contains `20261118063107_creator_self_publish_content_context_validation`. The archive also contains reconciled copies under `supabase/migrations_legacy_archive/reconciled/2026-12-20/` for the seven matching migrations, with version/name pairs matching the live records above.

This is a migration naming/version discrepancy requiring statement-level comparison. It is not evidence that the database is missing the self-publish contract: related live functions and creator lifecycle migrations exist. No migration history or schema was changed.

## 5. Cloudflare and protected API routes

Cloudflare API inspection confirms:
- `degame-site` has an active 100%-weighted deployed version and custom domains `degametv.com` and `www.degametv.com`.
- `degame-api` is deployed and its existing routes remain configured for `degametv.com/api/*` and `www.degametv.com/api/*`.
- `degame-api` has its existing Hyperdrive binding and `degame-objects` R2 binding.

These are control-plane configuration checks only. Public HTTP status, API response body/column filtering, unauthenticated 401, authenticated profile response, discovery event filtering, and domain resolution were not tested from this session.

## 6. Execution environment and verification

The connected GitHub integration supports repository/file read and write operations but does not provide a mounted checkout or shell. The active container has no DeGame checkout, no dependency tree, and external DNS resolution is unavailable. Therefore the required `npm ci`, test, typecheck, build, Wrangler dry-run, and browser/API smoke tests could not be run.

| Verification | Executed | Result |
|---|---:|---|
| `npm ci` | No | BLOCKED — no mounted checkout |
| Callback regression tests | No | NOT RUN |
| `npx tsx --test` | No | NOT RUN |
| Typecheck | No | NOT RUN |
| Production build | No | NOT RUN |
| Unit/portability/Worker tests | No | NOT RUN |
| `wrangler deploy --dry-run --config wrangler.degame.jsonc` | No | NOT RUN |
| Live home/discovery browser render | No | BLOCKED — no browser/runtime |
| Live Auth redirect verification | No | NOT VERIFIED |
| API auth/data-minimization checks | No | NOT RUN |
| Migration name/version audit | Yes | READ-ONLY; 7/8 requested names exact-match |
| Cloudflare Worker control-plane inspection | Yes | Worker domains/routes/bindings read back |

No pass is claimed for any test/build/deploy operation.

## Required next actions

1. Provide an authenticated, writable mounted checkout for `Mr-Right-Concept-Com/degametv` on `main` (or an execution environment connected to the repo) so the exact requested commands can run without triggering GitHub Actions.
2. Confirm the public DeGame web build uses `VITE_AUTH_CALLBACK_ORIGIN=https://degametv.com` (or the canonical www origin) and inspect the actual Supabase Auth URL configuration for the same redirect allowlist before sending test emails.
3. Perform statement-level comparison of the archived creator migrations against the live `statements` ledger; resolve the `creator_self_publish_content_creation` vs `creator_self_publish_content_context_validation` discrepancy without rewriting migration history.
4. Implement the persistent route shell and server-backed onboarding progress only after baseline build/tests are available.
5. Split Create into explicit Save Draft and Publish operations. Do not call `create_creator_screening` during Save Draft; retain the existing authorization, rights, quarantine and approved-publisher checks.
6. Run public Cloudflare HTTP/API verification and the Wrangler dry-run from the mounted checkout. Do not promote a deployment until all acceptance checks pass.

**Release gate:** Public LIVE = NO-GO. Paystack = DISABLED.
