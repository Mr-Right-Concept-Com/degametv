# DeGame single-provider email architecture

## Decision

All DeGame email delivery uses one canonical email capability and one selected provider binding in the existing Service Provider Registry/Vault. Supabase Auth remains the identity and token authority only; its built-in email sender is not the delivery provider.

The Auth Send Email Hook forwards signup confirmation, resend confirmation, password recovery, magic-link, invitation, email-change and reauthentication messages through the same internal `dispatch-email` function used by the rest of DeGame. That function resolves the enabled provider and credentials from `service_provider_bindings` and Vault at runtime. Provider selection, sender identity, endpoint, credential and message acknowledgement remain runtime configuration; changing the selected provider or its Vault credential does not require an application rebuild.

## Runtime path

```
Supabase Auth event
  -> HTTPS Auth Send Email Hook (signature verified)
  -> auth-email-hook Edge Function
  -> dispatch-email Edge Function (service-role-only internal call)
  -> email service-provider registry
  -> Vault credential resolution
  -> selected provider adapter
  -> provider delivery webhook
  -> delivery tracking / suppression / reconciliation
```

No API key or provider password is embedded in source. The Auth hook signing secret is separate from provider credentials: it authenticates Supabase's signed hook request and is not an email-provider credential.

## Source implementation

- `supabase/functions/auth-email-hook/index.ts`: validates the signed Supabase Auth hook, validates the action payload, creates an action-specific message, builds a one-time link from the allowlisted Auth redirect destination, and forwards the message to the existing dispatcher with a deterministic idempotency key.
- `src/pages/Auth.tsx`: token-hash signup/invite/magic-link callbacks now require an explicit user click before verification, reducing the chance that automated email link scanners consume single-use tokens.
- `src/pages/ResetPassword.tsx`: token-hash recovery links require an explicit user click before the recovery session is established and password update is enabled.
- Existing `dispatch-email`, provider adapters, provider registry/Vault, suppression checks, delivery tracking and Resend webhook remain the single delivery path.

## Required production configuration gate

The code deployment alone does not activate the Auth hook. Configure the hosted project's Auth Send Email Hook and function secret through the authorized project settings path:

1. Generate a new HTTPS Send Email Hook signing secret in the project's Auth Hooks settings.
2. Save the exact secret as the Edge Function secret `DEGAME_AUTH_EMAIL_HOOK_SECRET`. Never put it in source control or chat.
3. Set the Auth Send Email Hook URL to the project's generated Edge Function URL for `auth-email-hook`.
4. Keep the built-in SMTP sender disabled for Auth delivery; the Send Email Hook is the Auth delivery route.
5. Confirm the single canonical email provider binding is enabled for the intended test mode, has a valid Vault-backed credential, a configured sender address and a healthy provider test result.
6. Run signup, resend, recovery, invitation and email-change tests against a reserved test identity. Verify provider acceptance, delivery webhook, message tracking and callback completion.
7. Enable live routing only after the full test journey passes.

The current connected Supabase actions do not expose Auth Hook configuration or Edge Function secret management. Until those settings are completed, the deployed hook intentionally fails closed and Auth email delivery must not be declared operational.

## Safety

- Do not disable email confirmation to work around delivery failures.
- Do not send to a guessed or customer address during testing.
- Do not expose provider credentials or hook signing secrets.
- Do not change the canonical database schema or user records to configure email.
- A provider binding that is disabled, unhealthy or missing its required Vault credential must fail closed.


## DeGame-owned template registry and admin management

The platform now owns message content independently of delivery vendors. The canonical registry is stored in:

- `email_brand_themes`: global brand tokens and reusable email header/footer.
- `email_templates`: provider-agnostic subject, HTML, text, sender identity, variable schema, category and lifecycle.
- `email_template_versions`: immutable published snapshots.
- `email_event_assignments`: the shared Auth + platform event-to-template registry.
- `email_delivery_attempts`: privacy-preserving attempt ledger with event/template identity, hashed recipient, rendered subject, content hashes, provider message reference and safe failure code.

RLS is enabled on the registry and attempt ledger. Only `super_admin` users can access the template/theme/assignment/version/attempt administration surfaces; the version table permits read/insert only and does not permit client update/delete. Edge Functions use the service role for delivery and reconciliation.

The six DeGame-designed Resend templates have been imported into DeGame-owned rows and migrated to version 2: Welcome, Verify Email, Password Reset, Creator Onboarding, Payment Receipt and Live Event. Their original HTML layout and text content are retained with neutral variable names. Resend is not sent template IDs or template variables.

`email-renderer.ts` resolves the event assignment and published template, safely escapes variable values, supports basic `{{#if variable}}...{{/if}}` conditionals, applies the global brand theme, and generates plain text when a template has no text body. Existing full-width Premiere Night HTML layouts are preserved rather than nested inside a second wrapper.

Admin navigation is through the existing `/admin/settings/email` route and now provides five surfaces: Email Templates, Template Designer, Template Assignment, Email Provider Settings and Delivery Monitoring. Template editing creates drafts; publishing snapshots a new immutable version; restoring a version creates a draft. The provider panel stores credentials in Vault and never returns secrets. Provider health errors now include the HTTP status and safe diagnostic. Admin test sends are refused unless the runtime is explicitly configured as an isolated test-provider environment. Delivery monitoring reads the attempt ledger and can invoke the signed-webhook processing worker to reconcile queued provider events.

Current supported delivery adapters are Resend, Postmark, SendGrid and the configured generic HTTP adapter. SMTP and SES are not yet implemented adapters; do not advertise them as selectable/working until their adapter and conformance tests exist. Retry of an old attempt is intentionally not offered because the ledger stores only a recipient hash and does not retain a raw recipient or one-time Auth token; a safe retry requires a new explicitly supplied recipient/context rather than replaying sensitive content.

## Current activation state (2026-12-25)

- Supabase migration for the registry schema: applied.
- Seed migration: applied idempotently; six owned templates and event assignments are present.
- Original six HTML/text designs: imported and verified in the database as published version 2.
- Immutable version policies and Auth event assignment corrections: applied.
- Delivery attempt ledger migration: applied.
- Edge Functions deployed ACTIVE with exact-main source parity: `dispatch-email` v411, `auth-email-hook` v11, `email-admin-management` v5, `dispatch-provider-webhooks` v32, `admin-provider-control` v492.
- Resend `mail.degametv.com` remains verified and sending-enabled. Its webhook remains enabled with sent/delivered/delayed/bounced/complained/failed/suppressed/opened/clicked subscriptions.
- New Resend sender identity `mail.degame.tv` has been created in EU region with sending enabled, receiving disabled and tracking disabled. It is `not_started` until its DNS records are published. The existing verified domain was not changed.
- No live provider binding was enabled, no email was sent, and no Auth Hook configuration/secret was changed.

### Exact founder activation steps

1. In Supabase Dashboard → Authentication → Hooks → Send Email Hook, configure the HTTP hook URL:
   `https://dxijsbbdtwtbwdaajiyn.supabase.co/functions/v1/auth-email-hook`
   Generate the hook signing secret there, then set that exact same value as the Edge Function secret named `DEGAME_AUTH_EMAIL_HOOK_SECRET`. The value must never be committed or pasted into chat. The function verifies the Standard Webhooks signature itself, so its gateway setting remains `verify_jwt=false`.

2. In Admin → Email Management → Email Provider Settings, edit the existing `resend` email binding and paste a valid Resend API key into the **Test API credential** field first. Use a key that can read sending domains and send email; keep `is_live=false`. Preserve API base `https://api.resend.com`, send endpoint `/emails`, health endpoint `/domains`, health success path `data` and health success type `array`, and keep sender `hello@mail.degametv.com` until the alternate domain is verified. Save and run the health check; only an HTTP 200/healthy result permits the isolated signup, recovery, invite, receipt and webhook tests. Add a live credential and enable live mode only after every test passes.

### Alternate sender DNS for mail.degame.tv

Add the following DNS-only records at the authoritative DNS provider for `degame.tv`; do not alter any existing records for `mail.degametv.com`:

| Type | Host / name | Value | Priority |
|---|---|---|---:|
| TXT | `resend._domainkey.mail.degame.tv` | `p=MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQDES8zOeXR7NKCJkYLhOfg1DoVSYxz/u+EstpJaa6pgcv7VrGdaPtYXhQXyUsLKBScvTXu/JO1BV47/3wuoE1eCDfM8d6R/xl3QUUdk0olekpRRvjoqHJyrb01md86kZiIlSqoFCJSZzuoQv81EJJ1hjKtyvZQ9M6IsWZE+uEUkxwIDAQAB` | — |
| MX | `send.mail.degame.tv` | `feedback-smtp.eu-west-1.amazonses.com` | 10 |
| TXT | `send.mail.degame.tv` | `v=spf1 include:amazonses.com ~all` | — |
| CNAME | `rsend.mail.degame.tv` | `send.forge.rmta.net` | — |

Do not switch the sender to `mail.degame.tv` until Resend reports it verified. Tell the operator when DNS is in place so domain verification can be run.

### Remaining verification limits

Edge Function deployment completed successfully and exact-main parity was checked. The repository Deno unit tests, frontend lint/typecheck/build and full browser journeys have not been executed in this session. No real signup, password recovery, invitation, receipt delivery or webhook event has been exercised. Therefore the email platform is **implemented and deployed but not yet live-ready**.


## Least-privilege Resend credential testing (2026-12-25 continuation)

Use a Resend **Sending access** key, scoped to the verified sender domain, for delivery. Do not grant Full access merely to make a domain-list health probe return HTTP 200. Resend documents that a Sending access key can call only send-related endpoints and returns HTTP 401 `restricted_api_key` on read endpoints such as `GET /domains`. This is expected least-privilege behavior, not proof the key is invalid.

The admin provider health check now recognizes the exact `restricted_api_key` response as a valid sending-only credential scope, but leaves the binding's health state pending a real controlled send. Admin → Email Management → Email Provider Settings offers separate **Test credential** and **Live credential** test modes. Each sends exactly one DeGame-rendered message to the address explicitly entered by the administrator, using only the selected Vault credential. It does not change `is_live` or enable routing. A successful provider acceptance is logged with a hashed recipient and the signed delivery webhook later reconciles the attempt to `delivered`.

Before enabling live email, the provider-control function now enforces these server-side gates for the selected Resend binding:

1. Test-credential sends for `auth.verify_email`, `auth.password_reset`, `auth.invite` and `payment.receipt` must each reach `delivered` after webhook reconciliation.
2. At least one explicit live-credential test send must also reach `delivered` to the administrator-entered test recipient.
3. Only then may the admin configure the binding as enabled + live. A send-only key's expected domain-read restriction is accepted because the live credential has already passed a real delivery test.

Test idempotency prefixes are `degame-admin-test-test-` and `degame-admin-test-live-`. Do not manually edit these ledger records or mark them delivered. The signed provider webhook processor is the authority for delivery status.

The provider health endpoint's safe diagnostic is now surfaced in the admin panel. It redacts the configured credential and suppresses token-like opaque values; it does not return raw upstream response bodies.

### DNS management access

The connected Cloudflare account currently cannot see a zone named `degame.tv`, and its DNS connector is read-only. No DNS records were changed. Add the Resend records from the `mail.degame.tv` domain detail page at the authoritative DNS provider. Keep the existing verified `mail.degametv.com` records untouched. After the records are added, run Resend domain verification and wait for `verified` before changing the sender address.
