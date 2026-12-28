> **Architecture authority (2026-12-28):** ADR-026 and the Stage 3A contract reconciliation supersede any earlier suggestion that LiveKit is the initial/default SFU. DeGame Native is primary; LiveKit and all other external media platforms are optional secondary adapters only. See ADR-026-FIRST-PARTY-MEDIA-SOVEREIGNTY.md and DEGAME-LIVE-3A-CONTRACT-RECONCILIATION.md.\n\n# DeGame Live — First-Party Media Plane Contract

## Ownership and trust boundaries

- **Application plane:** TanStack Start/Nitro creator and viewer experiences. Handles UI and control requests only; never proxies media packets, segments or manifests.
- **Control plane:** authenticated session creation, creator capability checks, tickets/entitlements, lifecycle transitions, moderation, ledger references and audit events. Supabase/PostgreSQL store control metadata only.
- **Media plane:** dedicated DeGame SFU, relay, recorder and transcoder processes on separately provisioned compute and network. Browser media flows directly to these services.
- **Distribution plane:** WebRTC for interactive rooms; HLS/LL-HLS for scale and constrained connections; object storage and CDN delivery for replay/VOD.
- **Data plane:** metadata, double-entry ledger, analytics and S3-compatible object storage. Media bytes never pass through Vercel Functions or Supabase Edge Functions.

## Internal capability ports

src/lib/live/ports.ts defines capability boundaries for ingest, SFU control, relay credentials, transcoding, recording, simulcast, CDN signing, DRM and playback. Domain code consumes these contracts; runtime adapters are selected by deployment configuration and capability registration, not by provider names embedded in product logic.

## Lifecycle invariants

1. Browser preview/private test is never a public LIVE session.
2. LIVE is written only after the media plane confirms publisher connectivity and the control plane accepts the transition.
3. Ending, entitlement revocation and moderation close the SFU room and revoke playback grants before completion is reported.
4. Network interruption may enter a reconnectable state without destroying the broadcast during its grace window.
5. Replay becomes available only after recorder finalization, transcoder/package validation and entitlement reconciliation.
6. Viewer admission and concurrency leases are checked atomically before playback grants are minted.

## Deployment boundary

Media services under services/ are independent media-node workloads, never Vercel Functions or Supabase Edge Functions. This document defines the boundary; it does not claim that the media services are already implemented or deployed.
