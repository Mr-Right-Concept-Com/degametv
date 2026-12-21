# DeGame Live P0 — Existing Architecture Audit

Date: 2026-12-21

| Surface | Existing behavior | First-party target / disposition |
| --- | --- | --- |
| /studio/live | The index route redirected creators to the generic Create flow; Live management was at /studio/live/manage. | Index now opens the existing Live Studio page and its local device preflight. |
| Device preflight | Camera/microphone capture existed but required a manual start and had no screen preview. | Camera/mic permission is requested on Studio entry; screen preview is explicit and browser-mediated. All preview tracks stay local. |
| media-provider-control | Authenticates creators and uses configured provider control endpoints for legacy live creation/stop. | New create_live requests now fail closed with HTTP 503 until the DeGame media plane is deployed. Existing stop/reconciliation remains for already-provisioned streams. |
| stop_live lookup | A historical regression referenced stream.id before the stream record had been loaded. The last intact parent resolves p.streamId or falls back to p.screeningId. | Restored the intact implementation and added source regression tests for both lookup paths and creator ownership. |
| authorize-live-playback | Control-plane authorization resolves the canonical live stream/screening and checks event lifecycle, invite/ticket access and payment references before playback authorization. | Preserve those checks; replace legacy provider playback URL issuance with DeGame Playback and prefix-scoped CDN signing. |
| stream_configs | Legacy table stores provider, ingest URL, stream key, playback URL, simulcast targets and live flag; production baseline restricts access to service role. | Preserve for compatibility; never expose credentials to clients or use it as the new first-party session registry. |
| media-ingest-control | Creates authenticated multipart object-upload sessions through the registered storage capability. | This is object upload, not real-time media transport. Keep it off the SFU ingest path. |

## Implemented in this slice

- Restored truncated files from the last intact parent commit, including the full media control function and governance ledger.
- Added a regression test that asserts request streamId/screeningId selection and creator ownership filters.
- Added capability ports for ingest, SFU control, relay, transcoder, recorder, simulcast, CDN signing, DRM and playback.
- Replaced the Live Studio redirect with the existing Studio page plus local camera/microphone/screen preflight.
- Added an explicit fail-closed guard for new legacy provider-managed live creation.

## Not complete

- No Broadcast API, SFU, TURN relay, transcoder, recorder, HLS/LL-HLS packager, CDN signer or playback service is running.
- The local preflight is not a private media room. Upload bandwidth, media-engine connectivity and destination readiness remain BLOCKED.
- Existing provider-managed broadcasts may still be stopped and reconciled, but no new third-party live session can be provisioned through the legacy control function.
- No database migration was applied and no production service or secret was changed.
