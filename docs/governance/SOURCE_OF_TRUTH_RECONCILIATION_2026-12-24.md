# DeGame — Authoritative Source-of-Truth Reconciliation

**Status:** ACTIVE CURRENT-STATE OVERLAY — 2026-12-24  
**Repository:** `Mr-Right-Concept-Com/degametv` · **Branch:** `main`  
**Observed main HEAD before this overlay refresh:** `1e566d68c83583b97fe00c4ca27456635b8cb831`  
**Latest source implementation commit:** `1e566d68c83583b97fe00c4ca27456635b8cb831`  
**Product:** DeGame · **Primary origin setting:** `https://degame.tv`  
**Production certification:** NOT GRANTED · **Public LIVE:** NO-GO · **Paystack:** disabled

> This overlay supersedes stale current-status statements in earlier snapshots. It does not rewrite historical evidence. The 2026-12-20 inventory remains historical baseline; current status is recorded here and in STATE/QUEUE/LEDGER.

## 1. Operating authority and safety

- Product Constitution, accepted ADRs, Master Product Specification, detailed domain contracts and ADR-017 remain authoritative.
- Main-only source commits; no branches or PRs. Preserve one-file commit discipline.
- Canonical Supabase project: `dxijsbbdtwtbwdaajiyn`; Supabase Auth remains the only identity.
- No second identity, creator, Page, catalogue, event, ticket, wallet, ledger, entitlement, notification or provider system.
- No production DDL, migration application/history repair, reset, provider activation, payment, payout, customer communication or deployment occurred in this pass.
- Provider, AI, media, storage, email, social distribution, DNS, CDN and hosting vendors remain replaceable behind DeGame-owned contracts. Secrets stay server-side in Vault/secret references.
- KICK and Twitch are optional external destinations, not DeGame identity providers or dependencies. DeGame account remains the sole identity. Per-user OAuth, token refresh/revocation, provider-confirmed relay and separately labelled external metrics are required before any destination is considered connected.

## 2. Elorae clean-room reconciliation

- Source snapshot: `Mr-Right-Concept-Com/elorae-livestream-ai@794968feed0d617edb8db8f5beaffd4bf6e1fccb`.
- Static source inventory: 253 tree entries, 19 frontend page modules, 23 migrations, 7 Edge Functions and 3 Playwright E2E specifications.
- Reconciliation: `docs/architecture/ELORAE_CAPABILITY_RECONCILIATION.md`.
- This is capability-level extraction/adaptation, not a wholesale source/schema copy. DeGame has no runtime dependency on Elorae APIs, database, auth, credentials, hosting or deployments.
- Reused capabilities map to canonical DeGame Page/follow, live stream/screening, screening chat/poll, reaction, notification, media and provider contracts.
- Excluded: Elorae fake AI/avatar outputs and fabricated engagement counts, stock/Picsum media, direct client-side completed tips, unverified payment webhook fulfillment, duplicated auth/schema, and avatar marketplace financial/legal logic without review.

## 3. Source implementation committed on main

Latest code source commit: `503972b884581e79751cd29f069f86c3e438c035`.

- `/live`: first-party live discovery page at `src/pages/LiveDiscover.tsx`; canonical route `src/routes/live/index.tsx`; navigation and homepage live rail now point to `/live`. It reads published `public_screenings_catalog`, separates live from upcoming live-type records, provides search/loading/error/empty/retry states and links cards to the canonical `/movie/$slug` event landing. It does not query or expose private stream ingest/playback credentials.
- Live room reactions: existing `src/components/video/LiveReactions.tsx` reused and corrected to insert the authenticated user's ID, as required by the live-reaction RLS policy. It polls committed rows because the inspected Supabase Realtime publication does not include the live community tables.
- Existing `LiveCommunityPanel` and `screeningCommunity` remain canonical for screening chat, host moderation, polls and seat reservations.
- Creator storefront: `src/routes/creator/$slug.tsx` now preserves the persistent app shell and uses SPA navigation for internal links.
- `/creators`: real public directory at `src/pages/CreatorDirectory.tsx` and `src/routes/creators/index.tsx`; Navbar points to it. It reads canonical public Page records, searches and links to `/creator/$slug`. The creator storefront now uses the persistent `MainLayout` and SPA links for sign-in/content navigation rather than a detached header/full-page reloads. It does not create fake creator profiles.
- Global product language: root metadata, PWA manifest, home, cinema, event lifecycle and creator landing wording now describe global entertainment, live experiences, creators and communities. Creator landing no longer uses a film-submission CTA.
- Added `.github/workflows/degame-source-verification.yml` as a GitHub-native, non-deploying verification pipeline: locked npm install, lint, typecheck, live/provider contract suites, production build and Cloudflare Worker SSR smoke. `scripts/tanstack-start-smoke.mjs` now includes `/live`, `/creators` and `/creator/ssr-smoke`. No production secrets are supplied; only dummy public Supabase values are used for build/smoke.
- Existing creator storefront `/creator/$slug`, Page follow graph `follows`, Page team `page_members`, and published content catalogue remain the single source of truth.

## 4. Direct read-only Supabase evidence

Project `dxijsbbdtwtbwdaajiyn` was queried read-only. Focused evidence:

- `live_reactions`: RLS enabled; authenticated has SELECT/INSERT grants; INSERT policy requires `user_id = auth.uid()`; authenticated SELECT policy exists.
- `supabase_realtime` publication contains none of the inspected live reaction/chat/poll tables. Reaction overlay therefore uses bounded polling, not a claimed Realtime subscription.
- `public_screenings_catalog`: 2 published live-type upcoming records and 8 film-type upcoming records at inspection time.
- `pages`: anon SELECT grant and public visibility RLS policy exist; 2 public, non-archived Page records at inspection time.
- `stream_configs`: table is service-role-only and empty at inspection time. It has a legacy `simulcast_targets` JSONB column but no connected creator OAuth lifecycle.
- `service_provider_bindings`: the `live_streaming` capability is in the allowed capability set, but no active live provider binding was observed. Current returned email/payment bindings were disabled and unhealthy.
- `service_provider_secret_versions` is provider/capability-scoped and has no creator/user ownership column. No per-user external destination connection table was found.
- Vault schema and `vault.create_secret` / `vault.update_secret` functions exist. Their existence alone does not provide a creator OAuth lifecycle.
- No database schema, data, migration history, credentials, provider settings, payments, wallet or financial state was changed.



## 4A. Supabase advisor review — read-only, 2026-12-24 19:09

Full finding counts and sample function-body review: [Supabase Advisor Review](../audits/2026-12-24-supabase-advisor-review.md).

- Security: 28 RLS-enabled/no-policy findings (INFO), 1 `pg_net` extension-in-public warning, 27 anon GraphQL-visible objects, 89 authenticated GraphQL-visible objects, 7 anon-executable SECURITY DEFINER functions, 70 authenticated-executable SECURITY DEFINER functions, and leaked-password protection disabled.
- Performance: 93 unindexed foreign keys (INFO), 14 RLS initplan warnings, 76 unused indexes (INFO), 90 multiple-permissive-policy warnings.
- Health advisors returned no lints at observation time.
- Sample review of all 7 anon SECURITY DEFINER functions and 4 authenticated admin/Page functions found explicit public visibility or authorization checks in the inspected bodies. This is not blanket approval: the remaining 70 authenticated SECURITY DEFINER functions and all grants/RLS/GraphQL exposures still require a full review.
- Some no-policy findings are intentionally server-only; `service_provider_bindings` and `service_provider_secret_versions` were confirmed not client-readable. Do not add permissive policies to clear linter counts.
- No production change was made. Advisor findings add to the T3/PG release blockers.

## 5. Verification disposition (ADR-017)

| Gate | Status | Evidence / limitation |
|---|---|---|
| T1 — source/repository | PARTIAL | Changed source paths were read back through GitHub API at their exact blob SHAs. Full local diff/static inspection remains unavailable. |
| T2 — static/release | BLOCKED | GitHub-native verification workflow was committed, but GitHub API returned no workflow run for its push commit at inspection time; combined status contained only Vercel success. Typecheck, lint, tests, production build and Worker smoke remain NOT VERIFIED. |
| T3 / PG — PostgreSQL | READ-ONLY PARTIAL | Focused schema, grants, RLS/policies, publication, catalogue and Page counts read directly from the canonical Supabase project. No behavioral impersonation tests or writes. |
| T4 — functional | NOT TESTED | No authenticated browser/API, failure, denial, cross-tenant or provider workflow was executed. |
| T5 — runtime | BLOCKED | Vercel sandbox remains unavailable; GitHub API and Supabase access do not execute the frontend, Worker or Edge Functions. |
| PG behavioral | NOT TESTED | No mutation or impersonation was performed; no production DDL was authorized. |

No slice in this pass is VERIFIED or production-certified. GitHub Actions, Vercel status and deployment status are supplementary only, not acceptance authority.

## 6. Remaining implementation and external gates

1. Full creator/page lifecycle parity: follow notifications/preferences, Page team invitations/revocation, content publishing and authenticated E2E.
2. KICK/Twitch and other external destination lifecycle: proposed per-user OAuth/PKCE state, Vault token references, callback/revocation, provider capability manifests, destination health and relay integration. Existing schema does not yet represent these user-scoped connections; do not store user tokens in global provider bindings or legacy `stream_configs`.
3. Provider-confirmed simulcast using the existing DeGame broadcast session; independent destination failure must never interrupt DeGame's primary stream.
4. Real clips: source-time/DVR capture, rights, extraction, transcoding, storage, moderation and publication. The UI must not claim clip availability until this pipeline exists.
5. Live chat/poll/reaction authorization, rate limits, moderation/reporting and reconnection E2E.
6. Full Elorae capability-by-capability regression and all T1–T5 + PG gates.
7. Cloudflare deployment only after exact-commit source checks, runtime and database gates, routing and release NO-GO blockers are resolved.

**Current disposition:** PARTIALLY_COMPLETED. No Cloudflare deployment or production release is authorized by this overlay.
