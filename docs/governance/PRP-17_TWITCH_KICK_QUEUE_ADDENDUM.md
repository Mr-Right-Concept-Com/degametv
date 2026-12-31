# PRP-17 Queue Addendum — Twitch × Kick Complete Product Implementation

**Authority:** [Twitch × Kick Implementation Control Overlay](./TWITCH_KICK_IMPLEMENTATION_CONTROL_2026-12-31.md)  
**Detailed acceptance:** [Complete Product Blueprint](../product/TWITCH_KICK_COMPLETE_PRODUCT_BLUEPRINT.md)  
**Status:** OPEN / NOT IMPLEMENTED AS A WHOLE.

| ID | Work package | Minimum closure evidence |
|---|---|---|
| PRP-17A | Existing capability inventory and gap map | Exact routes/components/API/functions/tables/RLS/providers/jobs/tests; REAL/PARTIAL/BLOCKED/NOT-CERTIFIED/VERIFIED per capability |
| PRP-17B | Viewer discovery, following, channel and watch | DG-TK-01–03, 29; real discovery, preferences, player and follow persistence |
| PRP-17C | Creator onboarding, channel/Page and Studio | DG-TK-04–05, 30; same identity, approved capabilities, persisted Page/editor/Studio |
| PRP-17D | Live Control Room, ingest, resilience, mobile and same-session access | DG-TK-06, 14, 20, 28; real provider-confirmed session and unchanged session ID during access transitions |
| PRP-17E | Community, chat, moderation, points, polls, predictions and raids | DG-TK-07–11, 13; realtime persistence, role denial, audit, non-cash points |
| PRP-17F | Guest collaboration, multi-creator and multiview | DG-TK-12, 15; consent, scoped roles, reconnect, event participant and device capability evidence |
| PRP-17G | Memberships, gifts, tips, tickets, ads/campaigns/bounties and finance | DG-TK-16–20, 24; verified transactions, canonical entitlement, immutable ledger and reconciled payout |
| PRP-17H | Recording, VOD, clips, portrait variants, highlights and publishing | DG-TK-21–22; source lineage, rights, persisted publication and playback |
| PRP-17I | Analytics, intelligence and media kit | DG-TK-23, 29; metric provenance and source reconciliation |
| PRP-17J | Notifications, Admin and cross-client parity | DG-TK-25–28; preference-aware delivery, audited Admin operation, actual supported-device tests |
| PRP-17K | Integrated certification | All 30 DG-TK journeys plus existing Obi 22-step and 17-screen/82-route scope; exact ADR-017 evidence |

## Execution discipline
- Do not duplicate existing DeGame systems; extend the canonical owning domain.
- Resolve the actual dependencies in current QUEUE/STATE before starting each package.
- Main only; one file per commit; read back each write.
- No hardcoded vendors, secrets, project IDs, URLs or fee splits.
- No production DDL/history mutation, provider activation, money movement or deployment without the separately required approval and evidence.
- Update STATE with the actual blocker and exact SHA; append LEDGER; update NAV_MAP only after verifying source/runtime topology.
- A document, screen, mock, source assertion or passing build is not E2E completion.


## Second-pass completeness gate — mandatory (2026-12-31)
PRP-17A must perform a row-by-row reconciliation of Blueprint §3 and §9, including every sub-capability and supplemental acceptance check in §9.11. Broad labels such as “community”, “monetisation”, “analytics” or “mobile” are not sufficient coverage evidence. Each row must identify canonical owner and exact implementation/evidence pointers, with REAL / PARTIAL / BLOCKED / NOT-CERTIFIED / VERIFIED status. Do not duplicate an existing DeGame system.

PRP-17B–J must close all applicable details in §9.1–9.9. PRP-17K must prove:
- Original DG-TK-01–30 journeys unchanged.
- All supplemental checks in Blueprint §9.11, including negative/denial/failure/retry/race/idempotency cases.
- Existing Obi 22-step case study, 17-screen and 82-route acceptance inventories.
- Financial, entitlement, media-rights and provider reconciliation.
- ADR-017 T1–T5 + PostgreSQL evidence at exact main SHA and supported-device/runtime proof.

No queue item closes from documentation, a UI screen, a source grep, mocks, build-only evidence or a competitor feature name being present.


## Final cross-document reconciliation pointer — 2026-12-31

The final recheck is recorded in `TWITCH_KICK_FINAL_RECHECK_2026-12-31.md`. PRP-17 is the single integrated execution programme; legacy DG-LIVE-EXT-01–11 remain binding traceability/acceptance IDs and map into PRP-17A–N, not a parallel queue. PRP-17L owns optional Kick/Twitch OAuth, API, webhook/EventSub, token lifecycle and outbound relay/simulcast; PRP-17M owns truthful public marketing/help/creator education; PRP-17N owns cross-cutting privacy, accessibility, localisation, age/content assurance, rights, reliability, observability, anti-abuse and legal/compliance acceptance. DeGame Page is the sole user-facing term; “channel” is reserved for competitor descriptions or legacy technical identifiers. These additions are cumulative; DG-TK-01–30, Obi, 17-screen/82-route and ADR-017 acceptance remain unchanged. Status remains OPEN / NOT IMPLEMENTED AS A WHOLE.


## Final package ownership additions — PRP-17L–N (2026-12-31)

These packages are additive to PRP-17A–K and are required to close the gaps recorded in [Twitch × Kick Final Completeness Recheck](./TWITCH_KICK_FINAL_RECHECK_2026-12-31.md).

| ID | Work package | Minimum closure evidence |
|---|---|---|
| PRP-17L | Optional external platform integrations | DG-LIVE-EXT-07–09; explicit OAuth consent/scopes, token refresh/expiry/revoke/unlink, API operation and quota tests, webhook/EventSub signature/challenge verification, replay protection, idempotency, external event provenance, outbound relay/simulcast and failure recovery |
| PRP-17M | Public marketing, help and creator education | DG-LIVE-EXT-10; truthful Live, Creators, Clips, Community, Studio, Monetization, Integrations, Safety/Trust, Help and Creator Academy surfaces using existing DeGame site/CMS/design system |
| PRP-17N | Cross-cutting platform assurance | Privacy, accessibility, localisation, age/content assurance, rights, creator/moderator safety, anti-fraud, legal/payment/tax review, reliability, observability, capacity and incident/recovery evidence across every package |

### Legacy workstream mapping

DG-LIVE-EXT-01–11 remain binding traceability and acceptance IDs, not a second execution programme: 01→17A; 02→17B–C; 03→17D; 04→17E/17N; 05→17H; 06→17I/17M; 07→17L; 08→17L; 09→17J/17L; 10→17M; 11→17K. Preserve every criterion in the original [Kick/Twitch Capability Reconciliation](../product/KICK_TWITCH_CAPABILITY_RECONCILIATION.md).

PRP-17L–N do not renumber or replace DG-TK-01–30. PRP-17K remains the integrated certification owner and must include these new package requirements. DeGame uses **Page** as the only user-facing creator destination term; “channel” is reserved for competitor descriptions or legacy technical identifiers. Overall status remains OPEN / NOT IMPLEMENTED AS A WHOLE.
