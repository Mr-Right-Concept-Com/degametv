# degame main reconciliation — 2026-12-24

## Scope and preservation

The recovered working checkout contained 19 local-only commits and a 28-file uncommitted stash from the earlier DeGame Live / platform restoration work. Before reconciling, the local commit tip was preserved as `backup/live-work-2026-12-24` and the uncommitted changes were preserved in the local stash `backup/live-work-2026-12-24-recovered`. Neither backup was force-pushed or discarded.

The checkout was then synchronized to the current remote `main`. The recovered changes were compared against current `main` rather than replayed wholesale: the local branch was based on an older tree and a blind merge would have reintroduced older files over newer production work.

## Reconciliation findings

The following functional work is already represented in current `main` by newer or equivalent commits and current source:

- **Authentication and callback safety:** the public callback-origin resolver, signup/recovery callback routing, safe internal return-path validation, and creator-route auth boundary are present. Relevant main history includes `b7472c97`, `48df7715`, `6575290b`, `0a56dcf4`, `c2f4cd41`, `c477fcb3`, and `26dac00e`.
- **Creator onboarding and access:** resumable first-session onboarding, creator onboarding route protection, creator Page/storefront routes, and cached creator access across Studio navigation are present. Relevant history includes `2cc474d2`, `1eef0750`, `26dac00e`, `5b640070`, `0f6d3a37`, `25a8afd3`, and `7fe63e68`.
- **Verification:** identity/business provider routing, KYC submission/review functions, Page verification queues and review endpoints, and verification-gate corrections are present. Relevant history includes `19f61538`, `929bc175`, `299d236c`, `39b7d9ed`, `6da08de8`, `78bfe088`, and `d3d5efea`.
- **Route stability and generated route registration:** stable cached route data, refresh/focus behavior, creator route types, demo route registration, and current generated route tree are present. Relevant history includes `518aa2f4`, `e30e9315`, `1ea18cfc`, `519b7ed5`, `5a120a69`, and `d6a63436`.
- **Checkout restoration:** the current `BuyTicket.tsx` uses the nullable-default seat-reservation RPC contract without passing null optional arguments. The local checkout correction is therefore already reflected.
- **Live device preflight:** current `LiveDevicePreflight.tsx` includes camera/microphone setup and a private screen-preview action. Current `src/lib/live/ports.ts` includes the full capability contract set, including the signaling-token port; it is more complete than the older stashed copy.
- **Challenge lifecycle and media control:** current main keeps the authentication boundary before deferred imports and includes the newer provider-routing, creator-ownership and lifecycle safeguards. The older stashed copies were recovered from corrupted source and were not allowed to replace the current implementations.
- **Expo/native and migration tooling:** current main retains typed React Native refs and worklet globals and the canonical schema-comparison implementation. Older stashed variants used weaker typing or stale/broken source and were not replayed.
- **Governance records:** current main's governance ledger/state/queue already contain later evidence; older stashed copies were not used to overwrite them.

## Newly reconciled unique item

The creator-owned live-stop lookup was extracted into a pure helper and integrated into `media-provider-control`. It requires exactly one stream or screening selector and carries the authenticated creator ID into both query paths. Three tests cover exact selection, ownership scoping, and invalid/ambiguous input.

## Result

No stale branch-wide merge, force push, or destructive file replacement was performed. Current main remains the source of truth; the local backup tag and stash remain available for any later item-by-item review.


## Production provider-event rollout

The forward-only provider-event migration was applied to the live Supabase project. It creates the email delivery ledger and suppression tables, a Vault-generated HMAC key and service-role-only accessor, enriches routing metadata, and schedules the provider-event dispatcher every minute. The new tables are RLS-enabled and FORCE RLS; client roles have no table grants.

The generic webhook dispatcher is deployed and the cron worker is active. A signed Svix-format email event was sent through the live `provider-webhook` endpoint, accepted, claimed, dispatched and recorded; the synthetic test event was then deleted. The dispatcher handles email delivery/suppression, push delivery, identity and bank-verification evidence, and sanitized analytics events. Payment, live-streaming, domain-SSL and transcoder callbacks remain on their dedicated routes.

The Resend webhook is registered and enabled for the verified mail domain. Its signing secret is stored in Supabase Vault and both test/live webhook references are configured. The sender identity and health-probe contract are configured as `hello@mail.degametv.com`.

**Live email sending remains gated:** the previously stored Resend credential failed its API health probe (HTTP 400). A new domain-restricted `sending_access` key has been created, but the secret-transfer safeguard prevents ChatGPT from inserting that one-time token into Vault directly. The key must be pasted into the existing Admin → Settings → Email → Resend **Live API Credential** field and saved. Then run the provider health check; the binding must report healthy before it is enabled. No customer email was sent during this rollout.

Production payment activation and public LIVE remain disabled under the existing release guardrails. Existing, unrelated Supabase advisor findings (including older GraphQL exposure and SECURITY DEFINER warnings) were not changed by this provider migration.

## Public route and runtime-domain hardening

The API worker now executes the public domain resolver and public event discovery under a transaction-local `anon` role. The dedicated Hyperdrive login has explicit, non-inherited membership in `anon`; the public event table grant remains constrained by its existing RLS policies. The discovery projection excludes private playback manifests. Authenticated profile routes remain protected.

Production migration `20261224144327` records the least-privilege role and event-read grants. The deployed API worker was built from current `main` and promoted to 100% traffic. Live checks returned HTTP 200 for the homepage, domain resolution and public event discovery; an unauthenticated private profile request remained HTTP 401.

The frontend no longer requires a build-time `VITE_AUTH_CALLBACK_ORIGIN` for ordinary deployments. It derives the callback origin from the active browser origin by default, with an explicit override retained for deployments that intentionally use a separate canonical host. DNS/TLS and Supabase Auth redirect allowlists still need to authorize any newly introduced domain.

## Provider portability contract and remaining boundary

Provider credentials, webhook secrets, base URLs, endpoint maps, priority, health state and live/test mode are runtime configuration held through the provider registry and Vault-backed secret references. Rotating a key or changing an endpoint for an existing supported adapter does not require a frontend or Worker rebuild. The generic HTTP provider runtime supports providers that conform to its configured REST/JSON operation contract.

This does **not** mean every proprietary vendor protocol is already interchangeable. Capability-specific adapter contracts and some adapter selection remain code-owned; a vendor with a materially different authentication flow, payload format, callback signature or media/payment protocol needs a one-time adapter implementation and tests. Once implemented, its credentials and supported endpoint/configuration values remain Admin/Vault-managed. No API key is stored in source code.

The Resend live provider is intentionally still disabled: the production binding has no live credential reference and the last health check returned HTTP 400 for the old credential. The restricted replacement key must be saved through Admin → Settings → Email → Resend → Live API Credential, then health-checked before enabling live sends. No real recipient email was sent during this rollout.
