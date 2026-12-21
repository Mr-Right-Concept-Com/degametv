# DeGame Recorder

**Status: architecture scaffold — no recorder worker is deployed.**

Captures publisher tracks from the SFU through an internal media-plane interface, writes media objects directly to S3-compatible storage, finalizes manifests and emits idempotent replay-processing events. It must not download or proxy media through application/control-plane functions.

A replay becomes available only after recorder finalization, transcoder/package validation, metadata reconciliation and entitlement activation. Acceptance includes interruption recovery, bounded disk usage, multipart completion/abort, object integrity and playable VOD verification.
