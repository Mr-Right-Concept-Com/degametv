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

## Simulcast truth contract

A selected destination is not a live destination. DeGame may display **Connected** only after OAuth identity is resolved and credentials are stored. It may display **Provisioned** only after the destination API confirms a destination/ingest resource. It may display **Relaying** only after the media relay returns a durable relay ID and health checks pass. It may display **Live** only after the destination platform or its trusted event callback confirms the broadcast is live. Any missing evidence must be displayed as pending, unavailable, or failed.

## Official platform documentation

- KICK developer documentation: https://docs.kick.com/
- Twitch API and OAuth: https://dev.twitch.tv/docs/api/ and https://dev.twitch.tv/docs/authentication/
- YouTube Live Streaming API: https://developers.google.com/youtube/data/live/getting-started
- Meta Page Live Videos: https://developers.facebook.com/docs/graph-api/reference/page/live_videos/
- LinkedIn Live Events API: https://learn.microsoft.com/en-us/linkedin/consumer/integrations/live-video/
- X Livestream API: https://docs.x.com/livestream-api/introduction

