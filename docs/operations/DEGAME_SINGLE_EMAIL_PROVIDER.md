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
