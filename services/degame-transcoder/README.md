# DeGame Transcoder

**Status: architecture scaffold — no transcoding worker is deployed.**

Consumes authorized internal media outputs from DeGame SFU/Recorder and produces validated adaptive HLS/LL-HLS renditions. Target ladder includes audio-only, 240p, 360p, 720p, 1080p and policy-gated 2160p. The worker must enforce resource limits, job idempotency, cancellation and output validation.

Vercel and Supabase carry job metadata only. Media segments and playlists are written directly to S3-compatible object storage and delivered through the distribution plane.
