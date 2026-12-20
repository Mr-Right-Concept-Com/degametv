# DeGame Expo OTA configuration

**Disposition:** SOURCE-CONFIGURED / OTA DELIVERY DISABLED / DEVICE VERIFICATION PENDING  
**Governance:** ADR-023  
**No provider is selected by this document.**

## Current source behavior

- `expo/app.json` declares the `appVersion` runtime compatibility policy and disables update delivery by default.
- `expo/app.config.ts` enables updates only when both `DEGAME_OTA_ENABLED=true` and a non-empty `DEGAME_UPDATES_URL` are injected into the build environment.
- When either value is absent, updates remain disabled and automatic checks are set to `NEVER`.
- No provider URL, project identifier, channel, credential, access token, or signing secret is committed.
- The selected update transport must support the Expo Updates protocol and DeGame's signing/release requirements. The URL is deployment configuration, not a source constant.

## Required release controls before enabling

1. Select and approve a replaceable update transport; inject its URL only in the protected release environment.
2. Configure signing credentials and trusted update verification through the release system's protected secret store. Never expose signing secrets in app config or client runtime variables.
3. Define immutable release provenance, artifact digest, runtime compatibility, staged channels, operator approval, rollback target, and audit record.
4. Keep `DEGAME_OTA_ENABLED` unset or false for ordinary development and all unapproved builds.
5. Test update-disabled behavior, enabled test-channel delivery, signature rejection, runtime mismatch rejection, staged promotion, and rollback on physical iOS and Android devices.
6. Obtain explicit release approval before enabling production delivery.

## Environment contract

| Variable | Meaning | Required |
| --- | --- | --- |
| `DEGAME_OTA_ENABLED` | Explicit opt-in gate; only the exact value `true` enables OTA | Yes, to enable |
| `DEGAME_UPDATES_URL` | Approved transport's Expo Updates manifest URL | Yes, to enable |

These are build-time configuration inputs. Do not place private credentials in `EXPO_PUBLIC_*` variables or any value embedded in the application bundle. A configured URL alone is not proof of provider readiness, signing validity, or permission to publish.

## Release profile template

No `expo/eas.json` is added yet. The project identifier and build/update service are intentionally unbound. Once the transport, project binding, signing chain, and promotion controls are selected and approved, add the minimum provider-specific build profile in a separate reviewed change.

## Verification state

This is source configuration only. No OTA update has been published, no device has been updated, no Flutter files were changed, and Flutter/Expo feature parity remains unverified. See `docs/governance/ADR-023-MOBILE-CLIENT-AND-OTA-RECONCILIATION.md`.
