# DeGame Strategic Roadmap

**Product:** DeGame | **Domain:** `degame.tv`  
**Experience:** The Premiere Night  
**Ordering:** This roadmap defines strategic phases. Detailed execution order and current cursor are in `QUEUE.md`.  
**Status:** Target programme; current implementation and phase completion are NOT VERIFIED.

## Phase 0 — Repository, database, provider and delivery baseline
Audit current branch/commit, source, routes, UI, functions, schema, migrations, RLS/RBAC, jobs, provider adapters, Vault references, CI, tests, PRs, deployments, secrets exposure and product documentation. Reconcile the target specification against actual implementation. Record implemented, partial, broken, blocked, unverified and absent capabilities. Do not rebuild what works.

**Exit:** Evidence-backed current-state map, duplicate inventory, risk register, PR reconciliation, P0/P1 blockers and ordered queue with exact paths and acceptance criteria.

## Phase 1 — Canonical identity, onboarding, verification and application shell
Reconcile identity and role model; one Creator/Business application journey; canonical KYC/KYB case management; unified review queue; approval-gated Studio permissions; one Watching/Studio/Admin shell; runtime branding and feature gates.

**Exit:** E2E viewer registration, creator/business application, verification status, approval, permission grants and role-denial tests.

## Phase 2 — Catalogue, media assets, rights and publishing
Reconcile canonical catalogue/content/event models, media ingestion, storage, metadata, artwork, trailers, captions, QC, rights, territories and publishing. Implement guided Create foundations and public-page preview where dependencies allow.

**Exit:** Create/update/publish journeys for relevant content types with rights/QC/accessibility checks and persisted lifecycle.

## Phase 3 — Guest-first checkout, tickets and commerce access
Unify checkout orchestration while preserving specialised adapters; server-side pricing; email guest purchase; canonical ticket/pass; QR/secure link; account claim; My Seats; local currency/payment adapters; refunds/reversals; email retry; event settlement statement.

**Exit:** Guest and registered purchases, pending/failure/duplicate/reversal/refund and email failure paths; no false entitlement or ledger drift.

## Phase 4 — Premiere, schedule, lifecycle, playback and replay
Unified player experience with preserved route aliases; secure playback authorisation; time/territory/age/device/concurrency rules; scheduled sale/availability transitions; pre-show/live/processing/replay/VOD/expiry; automatic delisting and replay publication.

**Exit:** End-to-end ticketed premiere and replay lifecycle, including expiry, access denial and scheduler recovery.

## Phase 5 — Creator Studio and Business Control Room
One Create chooser and guided workflows for live, scheduled event, film, series/episode, clip and announcement; preview; AI assistance; readiness checklist; channel/storefront; team roles; audience/CRM; earnings, promotions and analytics surfaces.

**Exit:** Approved creator/business can create, schedule, publish and manage permitted content with working routes, persistence, permissions and tests.

## Phase 6 — Broadcasting and video execution fabric
Browser WebRTC/WHIP, professional OBS/vMix via supported RTMP/RTMPS/SRT, mobile broadcasting, ingest, stream keys, health, adaptive bitrate, low latency, recording, transcoding, packaging, CDN, failover, replay and observability through capability-based providers.

**Exit:** Real provider-backed broadcast and recording/replay tests; unsupported capabilities explicitly marked blocked.

## Phase 7 — Screening room, community and moderation
Pre-show lobby, live player/panel, realtime chat, moderators, safety tools, polls, gifts, announcements, reports, appeals, chat replay and post-live experience. Keep support chat distinct.

**Exit:** Multi-role viewer/moderator/creator journey with safety, abuse, permission and failure-path evidence.

## Phase 8 — Discovery, social graph and channels
Live directory, premiere calendar, categories, search, follows, Following feed, creator/business channels, recommendations, trending, clips/highlights, raids/shoutouts, notifications and promoted placement disclosure.

**Exit:** Discovery-to-follow-to-notification-to-watch journey with truthful metrics and privacy controls.

## Phase 9 — Creator monetisation and financial operations
Membership tiers, recurring billing, gifted memberships, perks, tips, gifts, purchased coins, promotional rewards, channel rewards, ads/sponsorship, wallet, immutable ledger, commissions, escrow, settlements, withdrawals, refunds and reconciliation.

**Exit:** End-to-end transaction and settlement tests across all commercial types with one financial source of truth.

## Phase 10 — External platform integrations and multistream
OAuth for Twitch, Kick, YouTube and future destinations; scope/refresh/revoke; capability-aware multistream; normalised permitted events; external metric provenance; retries and per-destination health.

**Exit:** Real sandbox/approved integration tests and explicit limitations per platform. DeGame-native features remain functional when disconnected.

## Phase 11 — Analytics, AI and recommendations
Creator/business analytics, event settlement reporting, platform metrics, AI-guided Create, moderation assistance, clip suggestions, discovery ranking, verification pre-checks and operational insights with governance and human review.

**Exit:** Metric provenance, permission, privacy, cost, safety and quality tests; AI cannot bypass approval/financial/security controls.

## Phase 12 — God Mode / Mission Control
Platform pulse, alerts, unified verification queue, searchable entity management, controlled impersonation, providers, Vault references, branding, modules, fees, policies, homepage curation, domains, analytics and audit.

**Exit:** Admin E2E for each privileged action, RBAC, step-up, audit, rollback and least-privilege checks.

## Phase 13 — Mobile, PWA and cross-device continuity
Mobile-first viewer experience, PWA installability, deep links, secure pass wallet, full-screen playback, swipe-up panels, push notifications, Flutter/native parity and shared API/entitlement contracts.

**Exit:** Cross-device ticket, identity, playback, notification and lifecycle journeys.

## Phase 14 — Full E2E, security, performance and production certification
Run complete acceptance suite, accessibility, load/soak, resilience, backup/restore, payment reconciliation, provider failure, webhook replay, privacy/security, legal/rights, operational runbooks, monitoring, cost review and release gates.

**Exit:** Exact-commit T1/T2 evidence, all P0/P1 resolved, real provider dependencies proven, incident/rollback readiness and explicit GO/NO-GO. No production certification by documentation alone.

## Cross-phase requirements

- Preserve DeGame USP and The Premiere Night design system.
- Benchmark relevant capabilities against Netflix/VOD, Twitch, Kick, Spixie and YouTube Live without copying proprietary systems.
- Reuse canonical domain systems; no duplicate wallet, ledger, tickets, identity, providers or lifecycle engines.
- Keep providers replaceable, credentials server-side and external services optional where possible.
- Record data migrations, legal/commercial dependencies and limitations.
- Every phase has acceptance criteria, tests and exact commit evidence.
- Phase completion does not imply production readiness unless release gates pass.

## Roadmap governance

Refine phases only after repository evidence. Preserve queue history and dependencies. Do not mark a phase complete because its documentation or UI exists. The detailed target and acceptance journeys live in `docs/product/MASTER_PRODUCT_SPEC.md`.
