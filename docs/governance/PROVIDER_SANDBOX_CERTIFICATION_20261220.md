# Provider Sandbox Certification — 2026-12-20

## Objective and safety

Prepare DeGame's existing provider registry so a selected vendor can be changed through runtime configuration and Vault credentials without rebuilding the frontend. Test every currently registered provider using test-mode credentials only. Do not activate live providers, send customer messages, create charges, issue refunds, initiate payouts, or modify any provider credential.

Repository: `Mr-Right-Concept-Com/degametv`  
Branch: `main`  
Live Supabase project: `dxijsbbdtwtbwdaajiyn`

## Runtime configuration contract

The canonical registry remains `public.service_provider_bindings`. Endpoint URLs, operation paths, auth headers/prefixes, response mapping, supported regions/currencies, priority and health response contracts are configuration data. Runtime consumers resolve them through the existing Vault-backed provider RPC. The browser receives no credential values or Vault secret references.

A provider switch among already-implemented adapters is a registry/Vault configuration change; it does not require a frontend rebuild. A genuinely new protocol/vendor still requires a conforming server-side adapter and one Edge Function deployment, but does not require rewriting product workflows or rebuilding the frontend.

### Sandbox guard

The `admin-provider-control` `test` action now:
- Refuses to test a binding marked live.
- Resolves only `test_credential` from the Vault admin-secret RPC.
- Requires a configured sandbox base URL and relative health endpoint.
- Does not change `enabled`, `is_live`, credentials or webhook secrets.
- Records healthy/unhealthy state and a sanitized result.

### Configurable health response contract

`provider-health-adapter.ts` now supports `health_success_path`, `health_success_value`, and `health_success_type`. This permits vendor response contracts such as Paystack `status: true`, Flutterwave `status: "success"`, Stripe account `id` string, and Resend `data` array. A generic HTTP 200 without a matching response contract is not accepted as healthy. Probes use HTTPS, GET, a same-origin relative path, manual redirects and a bounded timeout.

## Registered provider inventory and sandbox probe results

The live registry contained five non-removed bindings at the time of this check. All were disabled and in test mode. Four had test Vault references; Mobile Money had no test credential reference.

The following probes were read-only GET requests, made server-side using the Vault test credential. Only HTTP status and sanitized response fields were returned; no secret value was selected or emitted.

| Capability | Provider | Sandbox probe | Result | Disposition |
|---|---|---|---|---|
| Payments | Paystack | `GET https://api.paystack.co/balance` | HTTP 401 — provider reported invalid key | UNHEALTHY; replace test Vault key |
| Payments | Stripe | `GET https://api.stripe.com/v1/account` | HTTP 401 | UNHEALTHY; replace test Vault key |
| Payments | Flutterwave | `GET https://api.flutterwave.com/v3/balances` | HTTP 401 — invalid authorization key | UNHEALTHY; replace test Vault key |
| Email | Resend | `GET https://api.resend.com/domains` | HTTP 400 — API key invalid | UNHEALTHY; replace test Vault key |
| Payments | Mobile Money | No sandbox request possible | No test credential, base URL or vendor-specific endpoint contract | UNCONFIGURED; select a real Mobile Money vendor |

No provider was enabled. No live credential, test credential, webhook secret or Vault reference was changed. No payment, refund, payout, email, SMS, push or customer-facing operation was sent.

## Runtime configuration completed

All configuration below is stored in the existing provider binding records and remains disabled/test-mode.

### Paystack

- Base URL: `https://api.paystack.co`
- Health: `/balance`
- Checkout: `/transaction/initialize`
- Verification: `/transaction/verify` (reference appended by the Paystack adapter)
- Refund: `/refund`
- Checkout/verification/refund/webhook adapter keys explicitly set to `paystack`.
- Existing configured SHA-512 signature alias is now correctly normalized to HMAC-SHA512. Previously, the accepted `SHA-512` setting fell through to SHA-256 and would reject valid Paystack signatures.

### Stripe

- Base URL: `https://api.stripe.com`
- Health: `/v1/account`, response matcher `id` must be a non-empty string.
- Checkout: `/v1/checkout/sessions`
- Verification: `/v1/checkout/sessions/{reference}`; runtime uses the persisted provider checkout/session ID when available.
- Refund: `/v1/refunds`
- Adapter keys and Stripe webhook signature contract configured.
- A Stripe test webhook signing secret is still missing.

### Flutterwave

- Base URL: `https://api.flutterwave.com`
- Health: `/v3/balances`, response matcher `status == "success"`.
- Checkout: `/v3/payments`
- Verification: `/v3/transactions/verify_by_reference?tx_ref={DeGame reference}`.
- Refund: `/v3/transactions/{transaction_id}/refund`.
- Adapter keys and Flutterwave `verif-hash` webhook contract configured.
- A Flutterwave test webhook verification secret is still missing.

### Resend

- Base URL: `https://api.resend.com`
- Health: `/domains`, response matcher requires `data` to be an array.
- Send: `/emails`
- Existing verified-sender metadata retained.
- The current test API key was rejected. No email was sent.

## Source changes and deployments

| Change | Commit / deployment |
|---|---|
| Sandbox test action refuses live credentials and always selects the test Vault credential | `6e1f8677236a344545fa0b9a05a7c322017f5b6b`; `admin-provider-control` v435 |
| Configurable vendor health response matcher | `bc5e6dd3cd5fc7f745d26b7a3eb2dca12fbdb1b9` |
| Provider control passes configured health matcher | `284ff7e97d96213b55ccdea9c54e5640372ef0d6`; included in `admin-provider-control` v432 |
| Type-safe persisted settings narrowing | `4a3e9cd53ab36f574a1728615f29e22dfb240b97` |
| Paystack SHA-512 webhook signature fix | `67cc74fb7ea80d4464a27830bb447f54ef5bc0e0`; `payment-webhook` v469, `payment-status` v462, `process-live-payment` v431 |
| Health contract shared by payment adapter factory | `cee148c26d028d9fb4414a94f9120ea075fd364b`; `payment-webhook` v468 and `process-live-payment` v431 |
| Provider health adapter unit tests | `5d5b42b51e39f31827f3fbe940f6ed9ff3760a0f`; `be709e2620870cf46a1aacad577a5f2720a905e6` |
| Provider admin JWT verification config | `0532b576d48841c086ee70e4813ae4e865b76ce8` |
| Flutterwave verification-by-reference test corrected to `tx_ref` query mapping | `7d41633542c999278e99c0a1cecd63c5e351470b` |
| Payment checkout, webhook signature, verification and refund contract tests | `1691a073dcc97f3af68a0a11ff948006fbc5c7b8` |
| Manual release gate includes provider health and payment adapter tests | `ba47dcefa292a6e15af0a563d2ef9d3cc5b170af`; `541a83c759546ab5a6421d0321db1df4fa8edd88` |

The new Deno contract suites are included in the manual `migration-replay-reconciled` release gate. The workflow was not dispatched in this session, so these tests are committed but not yet executed. Do not claim compile/test certification until the manual gate succeeds.

The deployed `admin-provider-control` is now confirmed at v435 with platform JWT verification enabled; its handler additionally validates the user and `super_admin` role. `payment-webhook` remains JWT-disabled by design because it validates the provider's signed webhook. `payment-status` and `process-live-payment` remain JWT-disabled for guest checkout/status paths and perform their own request/order checks.

## Remaining certification blockers

1. Replace the four rejected test credentials through the existing Vault-backed Admin provider flow. Do not paste credentials into GitHub, SQL output, logs or browser configuration.
2. Add Stripe and Flutterwave test webhook signing secrets. Paystack currently has a test webhook secret reference.
3. Select a real Mobile Money vendor and configure its sandbox API, endpoints, credential and response contract. The generic `mobile_money` protocol key is not itself a vendor.
4. Run the Admin `test` action for each provider after credentials are corrected. Confirm each configured health response contract and mark healthy only from the actual test result.
5. Run sandbox checkout → webhook signature → provider verification → order fulfillment → idempotent retry → refund tests with dedicated synthetic accounts and test references. No such transaction was created in this session because all current payment test keys were rejected.
6. Configure a dedicated email test recipient/sink before sending a test message. Do not use a customer address.
7. Configure sandbox bindings for the other capability families before claiming them ready: identity, bank verification, video delivery, live streaming, FX, object storage, CDN, DRM, SMS, push, geolocation, analytics, AI text, AI moderation, AI embeddings, DNS resolution, domain SSL, media storage, media scanner and media transcoder.
8. Run the full manual Deno type-check, provider test suite, migration replay, application type-check/build and approved E2E tests. The new provider tests have not yet run.

## Safety and final status

- Five registered bindings inspected; four read-only sandbox probes attempted and all four were rejected by the current test credentials.
- One registered Mobile Money binding is incomplete and could not be probed.
- All five bindings remain disabled and `is_live=false`.
- No production provider was activated; no live transaction, refund, payout, delivery, or credential update occurred.
- Existing vendor configuration is now prepared for runtime switching without frontend rebuild, but no provider is certified ready until its test credential and operation-level sandbox suite pass.

**Disposition: PROVIDER FABRIC SOURCE/CONFIGURATION HARDENED; SANDBOX CREDENTIALS REJECTED; OPERATIONAL CERTIFICATION BLOCKED.**
