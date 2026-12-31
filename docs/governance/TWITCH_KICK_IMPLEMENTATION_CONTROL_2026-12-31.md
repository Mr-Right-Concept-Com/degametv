# Twitch × Kick Implementation Control Overlay — 2026-12-31

**Repository:** `Mr-Right-Concept-Com/degametv` · **Branch:** `main`  
**Product:** DeGame  
**Status:** Founder-approved scope reconciliation; implementation remains unverified until evidence is recorded.

## 1. Purpose and precedence
This overlay makes the founder-supplied “DeGame Product Research Lab — Twitch × Kick” binding DeGame product scope. It is additive to all current product/governance controls, including PRP-00–PRP-16, the Obi 22-step acceptance spine, the 17-screen audit, the complete route inventory, existing product contracts and all accepted ADRs. It does not replace or reduce any existing DeGame requirement. It does not add Bigo Live or YouTube research scope. The supplied research is not an instruction to copy proprietary branding, code, names, algorithms, commercial rates or undocumented behavior.

Canonical detailed specification: [Twitch × Kick Complete Product Blueprint](../product/TWITCH_KICK_COMPLETE_PRODUCT_BLUEPRINT.md).

## 2. Scope reconciliation
The blueprint's capability families are integrated into existing DeGame domains:
- Viewer discovery/retention → Home, Discover, search, Following, notification preferences and canonical catalogue.
- Creator channels → canonical Pages/creator identity, public content and follow.
- Creator onboarding/Studio → existing application, verification, capability grant, Page/team and Studio.
- Live control room → existing canonical live broadcast session, provider-neutral media engine and Unified Live Entertainment Contract.
- Community/chat/moderation → existing chat/community, points/rewards, reports and moderation contracts.
- Collaboration/raids/multiview → existing guest, event participant, collaboration and live-session contracts.
- Monetisation → existing checkout/order, memberships, gifts/tips, ticket/entitlement, wallet, immutable ledger, settlement and payout.
- VOD/clips/recaps → existing media library, recording, processing, catalogue, rights and playback.
- Analytics → existing event taxonomy, metric provenance and canonical financial/content records.
- Notifications → existing event-driven notification orchestration.
- Admin → existing route/permission registry, CMS, provider control plane, Vault, audit and God Mode.

No parallel domain model is approved. If current code/schema lacks a capability, extend the canonical contract and its owning service; do not add a second source of truth.

## 3. Binding product rules
1. A single canonical broadcast session supports preparation, live, reconnect, end, recording, VOD and clip lineage.
2. Same-session access conversion is mandatory: public/free, membership, ticketed, premium and private/invite access policies can change during a live session without ending/restarting it. Authorization changes are server-side, versioned, audited and race-safe.
3. Every scheduled item follows the existing countdown/lifecycle rule, not events alone. Event-to-live transition reuses the canonical scheduled/event/live model.
4. One canonical ticket/pass/entitlement is valid across email, account, My Seats, event and live playback according to policy.
5. One canonical wallet, immutable ledger and settlement/payout engine covers memberships, gift memberships, gifts, tips, tickets, ads, campaigns and rewards using distinct transaction types.
6. Purchased virtual goods, cash tips, earned points and promotional rewards are distinct instruments and must never be conflated.
7. Chat, points, polls, predictions, raids, badges, recognition and moderation are community infrastructure, with server-enforced role/permission and auditable outcomes.
8. Creator Page is a customisable entertainment destination, but platform safety, trust, pricing, access and legal disclosures cannot be hidden.
9. Creator analytics must identify source, metric definition, aggregation window, freshness and native/external provenance.
10. Creator revenue share, eligibility, gift pricing, ads and bounty terms are DeGame policy, not copied Twitch/Kick terms.
11. Mobile/IRL, multi-guest, multiview, simulcast and encoder support are capability-declared and verified per provider/device; unsupported capabilities fail safely.
12. Provider secrets remain exclusively in the DeGame Central Vault and are resolved through runtime-selectable adapters. No hardcoded provider or environment endpoint.
13. Public viewer access remains low-friction and guest-first where existing access policy permits.
14. All existing DeGame product, ticketing, cinema, event, Creator/Business, Page, wallet, media, admin, brand and deployment requirements remain in scope.

## 4. New execution programme entry — PRP-17
**PRP-17 — Twitch × Kick complete capability parity and DeGame extension.** This is an additive programme slice under the existing PRP-00–PRP-16 governance; it does not authorise skipping baseline, safety, migration, runtime or verification dependencies.

Work packages:
- PRP-17A: capability-by-capability code/schema/route/provider/test inventory and status classification.
- PRP-17B: viewer discovery, following, channel and watch experience.
- PRP-17C: creator onboarding, Page/channel editor and Studio operating workspace.
- PRP-17D: Live Control Room, ingest/health/reconnect, mobile/IRL and same-session access conversion.
- PRP-17E: chat, moderation, points, rewards, polls, predictions, community milestones and raids.
- PRP-17F: guest collaboration, multi-creator broadcast, shared interaction and event multiview.
- PRP-17G: memberships, gift memberships, virtual gifts, tips, ticketed access, ads/campaigns/bounties and creator earnings, all on canonical finance.
- PRP-17H: recording, VOD, clips, portrait variants, highlights/recaps and publishing lifecycle.
- PRP-17I: analytics, creator intelligence, media kit and provenance.
- PRP-17J: notifications, retention loops, Admin operations and cross-client parity.
- PRP-17K: integrated 30-journey DG-TK certification and closure.

Dependencies: each work package is ordered by the actual source/schema/provider dependency map and current QUEUE/STATE. PRP-17 does not override PRP-00/01/02 safety and control-plane dependencies or any more specific accepted ADR. Independent slices may proceed only where the current queue and dependency graph permit. Preserve the main-only, one-file-per-commit, read-back-after-write and no-unnecessary-workflow/deployment rules.

## 5. Required evidence
Use the 30 DG-TK journeys in the blueprint, plus the existing Obi 22-step journey and 17-screen/82-route inventories. Every capability receives an evidence-backed status and exact source path/route/API/domain/schema/RLS/provider/test references. For VERIFIED, record:
- exact main commit SHA and read-back;
- T1 source/type/lint/build evidence;
- T2 unit/integration/contract evidence;
- T3 PostgreSQL migration/schema/RLS/grant evidence;
- T4 real browser/API E2E positive, denied, failure, retry, race and idempotency evidence;
- T5 runtime/mobile/device evidence where applicable;
- financial/provider/media reconciliation and audit evidence;
- residual risks and unsupported platform capabilities.

ADR-017 remains mandatory. No mock data, screenshots alone, source-presence checks, CI/deployment status or documentation may be used as feature-completion proof.

## 6. Implementation order and release boundary
First revalidate current main and all relevant source/contracts; then map each capability to canonical existing systems and close blockers in the current ordered queue. Implement only dependency-ready vertical slices. For each slice: inspect → reuse → extend/refactor → implement UI/API/backend/schema/provider/security → test → exact-main read-back → update QUEUE/STATE/NAV_MAP/LEDGER. No broad rewrite, duplicate domain, destructive migration, production provider activation, payment/payout movement or deployment is authorised here.

This overlay records product scope, not completed code. Production remains NO-GO until every required control and release gate is independently certified and explicitly approved.

## 7. Document synchronization
The blueprint is the detailed capability contract. This overlay is the reconciliation and PRP-17 authority. Existing Master Product Specification, Competitor Benchmark, Architecture/Domain Contracts, Provider Fabric, Unified Live Entertainment Contract, design system and detailed domain contracts remain authoritative in their domains. Existing QUEUE/STATE/ROADMAP/LEDGER/NAV_MAP retain their authority; PRP-17 work must be recorded there as implementation advances. The Control Index now links this overlay, the blueprint and the PRP-17 queue addendum. Historical evidence remains append-only and must not be rewritten.


## 8. Second-pass founder research reconciliation — mandatory detail
A second-pass audit of the full supplied research is recorded in Section 9 of the [Complete Product Blueprint](../product/TWITCH_KICK_COMPLETE_PRODUCT_BLUEPRINT.md). This section is binding and closes the risk that a broad feature label could hide omitted sub-capabilities. PRP-17A must map each sub-capability to exact existing DeGame route, component, API, Edge Function/Worker, domain service, schema/table/view, RLS/grant, provider adapter, background job, event, test and runtime evidence.

Explicitly included: discovery shelves and viewer preference/hide/block controls; complete channel/Page sections and editor lifecycle; player resilience and entitlement transitions; live preflight and Stream Manager-equivalent Live Control Room; creator mobile mode; full chat controls and automated hold-for-review moderation; non-cash points/rewards, polls, predictions, collective milestones and raids; guest/Shared Chat/multiview collaboration; all creator revenue streams and gift/virtual-currency separation; ads/campaigns/bounties and creator programme policy; canonical earnings/ledger/payout lifecycle; recording/VOD/highlights/clips/portrait edits/recaps/stories; analytics provenance/media kit; notification preferences and delivery operations; and comprehensive role-denial/failure/recovery testing.

Competitor-specific names, prices, revenue splits, thresholds, programme eligibility, exclusivity and device limits are reference observations only. DeGame must establish its own approved policy and tested client limits. No gambling-like real-money predictions; points remain non-cash unless separately reviewed and authorised. No competitor branding, proprietary code, trade dress or undocumented behavior is to be copied.

The original DG-TK-01–30 and PRP-17A–17K are preserved. The supplemental acceptance checks in Blueprint §9.11 are mandatory additions to the relevant journey evidence, not a replacement journey set. PRP-17K closure requires all original and supplemental checks plus Obi, 17-screen/82-route and ADR-017 evidence.


## Final cross-document gap closure — FRC-01–FRC-07 (2026-12-31)

The final audit is [Twitch × Kick Final Completeness Recheck](./TWITCH_KICK_FINAL_RECHECK_2026-12-31.md). It is binding and additive. PRP-17 is the single integrated programme; legacy DG-LIVE-EXT-01–11 map into PRP-17A–N and are not a parallel programme. PRP-17L owns optional external OAuth/API/webhook/EventSub/token lifecycle and relay/simulcast; PRP-17M owns truthful public marketing/help/creator education; PRP-17N owns cross-cutting privacy, accessibility, localisation, age/content assurance, rights, safety, anti-fraud, legal/commercial, reliability, observability, capacity and incident/recovery evidence.

The existing 2026-12-25 [Kick/Twitch Capability Reconciliation](../product/KICK_TWITCH_CAPABILITY_RECONCILIATION.md) remains binding for integration-specific requirements. DeGame's user-facing creator/organisation destination is **Page**; “channel” is reserved for competitor descriptions or legacy technical identifiers. Existing DG-TK-01–30, §9.11 supplemental checks, Obi 22-step, 17-screen/82-route, PRP-00–PRP-16 and ADR-017 remain cumulative. No implementation or release status is implied; PRP-17 remains OPEN.
