# DeGame Live Destination Platform Coverage

**Architecture:** DeGame Provider Fabric + creator-owned OAuth connections + the DeGame media relay plane.  
**Product rule:** a platform appears in Studio only when its provider binding is configured, enabled, healthy, and its required account/API permissions are available. Platform names and endpoints are administrator-supplied registry data, not frontend constants.

## Destination classes

1. **API-managed OAuth destinations** — creator authorizes an external account; DeGame stores tokens in Vault, provisions a broadcast through a provider adapter, and requires provider status confirmation.
2. **RTMP/RTMPS destinations** — the platform or creator supplies a valid ingest URL and stream key. Credentials must be stored server-side; the media relay must prove the target is receiving the broadcast before DeGame reports it active.
3. **Manual-only destinations** — the platform does not provide approved automation or the app has not received API access. DeGame may show setup instructions, but must not claim an automated connection or simulcast.

## Platform coverage and constraints

| Platform | Integration path | Gate before enabling |
|---|---|---|
| KICK | OAuth 2.1 + API scopes where available; stream-key/RTMP relay where the authorized account contract permits | Registered app, approved scopes, account identity lookup, stream-key permission, provider status and relay confirmation. |
| Twitch | OAuth 2.0 authorization code + PKCE; Helix APIs and RTMP ingest | Registered Twitch application, creator consent, correct user scopes, token validation/refresh, broadcaster identity and live status. |
| YouTube Live | Google OAuth 2.0 + YouTube Live Streaming API | Google Cloud project, enabled YouTube Data API, approved OAuth consent/scope, channel owner authorization, broadcast/stream binding and lifecycle confirmation. |
| Facebook Live | Meta OAuth + Page Live Video API | Meta app review/permissions, Page task access, eligible Page/account, Live Video API availability, ingest and live status confirmation. |
| Instagram Live | RTMP/RTMPS or Meta-approved account-specific workflow | Professional account eligibility and the currently approved Meta workflow. Do not assume a general public API or that Facebook Page scopes authorize Instagram Live. |
| LinkedIn Live | LinkedIn Live Events API + RTMP(S) ingest | LinkedIn Live Events API program approval, correct member/Page permissions, event registration and recipe/status confirmation. |
| X Live | X Livestream API where whitelisted; otherwise platform Live Studio/manual RTMP workflow | Livestream API allowlist, OAuth user context and broadcast scopes. Without allowlist approval, manual-only; do not expose an unsupported API control. |
| TikTok LIVE | Approved partner/API integration where granted; otherwise manual platform workflow | TikTok developer/partner approval, LIVE product access, creator eligibility and required regional/account permissions. No generic public API assumption. |
| Custom RTMP/RTMPS | Creator-supplied ingest destination through the DeGame relay | Validate TLS ingest URL, encrypt stream key in Vault, protect key reveal, test relay and destination health, and support rotation/revocation. |

This matrix is a product coverage target, not a statement that DeGame currently has production credentials, app-review approval, whitelisting, or working relay infrastructure for every platform.

## OAuth provider configuration contract

The existing `live_destinations` provider capability is configured in Admin → Provider Registry. The provider's OAuth app client secret is stored through the existing Vault credential rotation path. Public settings may include:

- `display_name`
- `oauth_authorization_url`, `oauth_token_url`, `oauth_redirect_uri`, optional `oauth_revoke_url`
- `oauth_client_id`, `oauth_token_auth_method`, `oauth_scopes`
- `oauth_identity_url`, `oauth_identity_id_path`, optional `oauth_identity_name_path`
- optional `oauth_identity_headers` for provider-required non-secret headers
- `oauth_success_redirect_url`, `oauth_error_redirect_url`
- operation endpoint contracts for destination creation, deletion and health

Never put a client secret, access token, refresh token, stream key, or private credential in `settings`, browser storage, logs, or client-visible responses. Use the Vault credential field for the OAuth app secret and the per-creator connection Vault references for OAuth tokens.

## Verified provider configuration profiles

These are registry configuration profiles, not hardcoded runtime provider branches. Admin must still enter the real app client ID/secret, register the callback URI, enable the required scopes, and test against a creator-owned account before enabling a provider.

### KICK

The official KICK OpenAPI specification documents the user authorization URL, token URL, channel and user endpoints, the `streamkey:read` scope, and the channel stream URL/key response fields.

- OAuth authorization: `https://id.kick.com/oauth/authorize`
- Token endpoint: `https://id.kick.com/oauth/token`
- Revoke endpoint: `https://id.kick.com/oauth/revoke` (Basic auth with client ID and client secret)
- Identity endpoint: `https://api.kick.com/public/v1/users`
- Identity mapping: `data.0.user_id` and `data.0.name`
- Identity scope: `user:read`
- Destination/health/status endpoint: `GET /public/v1/channels`
- Destination ID mapping: `data.0.broadcaster_user_id`
- Ingest URL mapping: `data.0.stream.url`
- Stream key mapping: `data.0.stream.key`
- Provider status mapping: `data.0.stream.is_live` (`true` / `false`)
- Stream-key scope: `streamkey:read`; channel metadata read uses `channel:read`
- This endpoint is GET-based and returns the authenticated broadcaster's channel when no query is supplied. No platform-side delete/stop operation is assumed; DeGame removes the target locally and retires the stored ingest credentials.

### Twitch

The official Twitch API documents Get Users, Get Stream Key, Get Streams and token revocation. Get Stream Key requires the `channel:read:stream_key` user scope and a `Client-Id` header matching the OAuth client.

- OAuth authorization: `https://id.twitch.tv/oauth2/authorize`
- Token endpoint: `https://id.twitch.tv/oauth2/token`
- Revoke endpoint: `https://id.twitch.tv/oauth2/revoke`
- Identity endpoint: `https://api.twitch.tv/helix/users`
- Identity mapping: `data.0.id` and `data.0.display_name`
- Identity header: `Client-Id: {{oauth_client_id}}`
- Required stream-key scope: `channel:read:stream_key`
- Destination key endpoint: `GET /helix/streams/key`, query mapping `externalAccountId → broadcaster_id`
- Stream-key mapping: `data.0.stream_key`
- Destination ID source: `external_account`
- Ingest URL: `rtmps://live.twitch.tv/app`
- Provider status endpoint: `GET /helix/streams`, query mapping `externalAccountId → user_id`
- Provider status mapping: `data.0.type`; live value: `live`
- Destination headers: `Client-Id: {{oauth_client_id}}`
- Twitch token revocation requires `client_id` and `token`, not the OAuth client secret; configure `oauth_revoke_auth_method=none`.

The adapter supports per-operation HTTP method and query-parameter mappings so the same creator-token adapter can call these different API contracts without hardcoded provider branches.

## Relay provider configuration

The Admin Provider Registry now has a separate `live_relay` capability. This is deliberately distinct from each social destination's `live_destinations` binding:

- Required relative HTTPS API operations: `start_relay`, `stop_relay`, `relay_status`.
- Required settings: `relay_id_path`, `relay_status_path`, `relay_active_status_values`, `relay_stopped_status_values`.
- Optional `relay_operation_methods` selects GET/POST/PUT/PATCH/DELETE per operation; defaults are POST start, DELETE stop and GET status.
- The relay API credential is entered through Admin Provider Registry and stored in Vault.
- The DeGame server passes the live HLS source URL and the selected destination's RTMP(S) ingest URL/stream key from Vault to the configured relay provider over HTTPS. Those credentials are never returned to the browser.
- The relay provider must return a relay ID and a configured active status before DeGame marks a target as Relaying. Stop is accepted only after an explicitly configured stopped status is returned.
- The current implementation expects the configured relay provider to pull the DeGame live playback HLS source and push to the destination RTMP(S) output. The relay provider must support that contract and must not log destination stream keys or source URLs.

No relay provider has been configured or deployed by this source change. Until an administrator adds and health-checks a real relay service, the Studio Start Simulcast control remains disabled.

## Simulcast truth contract

A selected destination is not a live destination. DeGame may display **Connected** only after OAuth identity is resolved and credentials are stored. It may display **Provisioned** only after the destination API confirms a destination/ingest resource. It may display **Relaying** only after the media relay returns a durable relay ID and health checks pass. It may display **Live** only after the destination platform or its trusted event callback confirms the broadcast is live. Any missing evidence must be displayed as pending, unavailable, or failed.

## Official platform documentation

- KICK OpenAPI specification: https://api.kick.com/swagger/doc.yaml
- KICK developer documentation: https://docs.kick.com/
- Twitch Get Stream Key and Get Streams: https://dev.twitch.tv/docs/api/reference/streams
- Twitch OAuth token revocation: https://dev.twitch.tv/docs/authentication/revoke-tokens/
- Twitch scopes: https://dev.twitch.tv/docs/authentication/scopes/
- YouTube Live Streaming API: https://developers.google.com/youtube/data/live/getting-started
- Meta Page Live Videos: https://developers.facebook.com/docs/graph-api/reference/page/live_videos/
- LinkedIn Live Events API: https://learn.microsoft.com/en-us/linkedin/consumer/integrations/live-video/
- X Livestream API: https://docs.x.com/livestream-api/introduction

