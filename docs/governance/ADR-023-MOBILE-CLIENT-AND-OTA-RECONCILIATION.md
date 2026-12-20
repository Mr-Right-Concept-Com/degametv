# ADR-023 — Mobile client coexistence and DeGame-controlled OTA

**Status:** Accepted as a source-governance/reconciliation record; mobile parity and OTA runtime NOT VERIFIED.  
**Date:** 2026-12-20

## Context

The repository contains an Expo application and an existing Flutter client (the current repository inventory identifies 207 Flutter files). Both are retained. The presence of one client does not authorize deleting, archiving, or breaking the other.

## Decision

1. **Flutter remains a supported-client codebase during coexistence.** Preserve all 207 Flutter files and their platform scaffolding. Do not represent Flutter as API/identity-parity complete without route-by-route authenticated and negative-path evidence.
2. **Expo is the forward canonical mobile integration target for new parity work**, subject to the same canonical DeGame API, identity, authorization, entitlement, payment and provider contracts as web. Expo must not create parallel business rules or bypass server-side authorization.
3. Client support does not imply feature parity. Maintain an explicit parity matrix and mark each client/flow SOURCE-COMPLETE / AWAITING-RUNTIME-EVIDENCE until exact-device T1/T2 and applicable PG checks exist.
4. **OTA is DeGame-governed, not vendor-owned product policy.** Release authorization, channel promotion, runtime compatibility, signing credentials and rollback policy remain under DeGame control. A hosting/update transport may be replaceable; no provider-specific secret or update URL may be embedded in source.
5. Batch 4 adds an `appVersion` runtime policy and keeps OTA disabled by default in `expo/app.json`. `expo/app.config.ts` enables updates only when `DEGAME_OTA_ENABLED=true` and `DEGAME_UPDATES_URL` is injected. `expo/eas.json` remains absent because no project identifier, signing credential, channel or release profile has been approved. See `expo/ota-config.md`.
6. Before enabling OTA, define injected environment/configuration for update transport, runtime compatibility policy, immutable release provenance, signed artifact verification, staged channels, rollback, and an operator-controlled promotion gate. Keep production update delivery disabled until those controls and device tests are proven.
7. Do not add a hardcoded third-party URL, token, project ID, or signing secret to `app.json`, `eas.json`, source, or documentation.

## Consequences and current disposition

- Expo app config exists at `expo/app.json`; no `expo/eas.json` exists at the inspected HEAD.
- Flutter source is preserved; supported-client coexistence is documented, not parity-certified.
- OTA configuration is **SOURCE-CONFIGURED / DELIVERY DISABLED / DEVICE VERIFICATION PENDING**. The transport remains unbound; no release or update was published.
- Canonical API/identity parity requires a per-journey comparison of auth/session refresh, account lifecycle, ticket entitlement, playback authorization, live access, wallet/payout read paths, deep links, push registration and logout/account deletion across clients.

## Verification required

- T1: inspect exact client source/config and verify no hardcoded credentials or provider endpoints.
- T2: independently build and launch each supported client; verify update-disabled and update-enabled test channels, runtime mismatch rejection, signature validation, staged promotion and rollback.
- PG: read-only verification of any server-side release authorization/audit records and relevant access controls.
- T3/T4: authenticated and negative-path tests for shared identity, entitlement and API contracts on physical iOS and Android devices.
- T5: authorized runtime observation of staged update delivery and rollback. No production rollout without explicit approval.

This ADR records architecture intent and observed configuration only. It does not certify either mobile client, authorize deletion of Flutter, configure an OTA vendor, or authorize production release.
