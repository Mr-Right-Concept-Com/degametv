# DeGame — Domain Portability and Sender Identity

**Decision status:** Architecture contract adopted · implementation tracked separately  
**Date:** 2026-12-26  
**Scope:** Platform hostnames, tenant/content hostnames, authentication callbacks, email sender identities, asset origins, DNS, TLS and routing.

## Decision

DeGame must not be bound to one website domain, one mail domain, one DNS vendor or one email vendor. Domain identity is runtime configuration owned by DeGame. Changing the active domain or provider must not require a frontend rebuild, a backend rewrite, a new database, or a second domain-management subsystem.

The verified `mail.degametv.com` domain is the **current operational sender default** because it is verified. `mail.degame.tv` remains an available alternate pending DNS verification. This is not a permanent product-domain decision: the website's canonical hostname and the email sender domain are independent bindings.

## One control plane, not scattered settings

Provide one Admin → Platform → Domains & Identity control surface. It owns the domain lifecycle and exposes capability-specific bindings in one place:

- **Web:** primary/canonical hostname, accepted aliases, redirect policy and origin.
- **Authentication:** allowed callback and logout-return origins for each verified hostname.
- **Email:** sender profiles, verified sender domains, display name, reply-to and purpose.
- **Assets/media:** public asset and CDN origins, signed URL origin policy.
- **Routing/security:** DNS verification, TLS/SSL state, route target, CORS/host allowlists and provider health.

A hostname is a domain record. A capability binding says what DeGame may use that hostname for. Do not create separate, competing website-domain, email-domain and custom-domain registries. Evolve the existing Domain Control Plane and preserve compatibility with the current `release_domains` and `domain-control` contracts. Any schema consolidation must be additive, backward-compatible and gated by the migration reconciliation in the current release queue.

## Runtime contract

1. Every domain has a stable DeGame-owned identifier; code references that identifier or a logical purpose, never a literal hostname.
2. Domain records carry scope (platform, tenant or content), normalized hostname, verification state, enabled capabilities, provider binding, TLS state, lifecycle state and audit metadata.
3. Each capability has one active default binding per environment, with explicit aliases and deterministic fallback rules.
4. URL builders resolve the active runtime binding. They must not derive canonical origins from a build-time `VITE_*` override. When an incoming request is on a verified alias, same-origin links may remain on that alias; canonical redirects follow the configured policy.
5. Domain/provider adapters are replaceable. Cloudflare, Resend or any future DNS, CDN, hosting or mail provider is an adapter selected through the provider registry. Credentials remain in Vault/secret references.
6. Admin changes are validated, audited and propagated through runtime-config cache invalidation. No rebuild is required.
7. Removing a domain means disable/drain/retire it and remove its provider route after dependencies are migrated. Preserve historical records and audit events; do not hard-delete references still used by tickets, email logs, signed URLs or callbacks.

## Email sender identity contract

- Email templates select a logical sender profile (for example, `transactional-default`), not a provider or domain hardcoded into each template.
- A sender profile resolves at dispatch time to a verified sender domain, provider binding, local-part/address, display name and reply-to.
- The provider adapter receives the resolved sender identity and the provider credential from Vault. Switching Resend to another provider, or switching `.com` to `.tv`, is a runtime configuration change.
- Template-level overrides are allowed only when they reference a verified profile or an explicitly permitted address on a verified domain. They must not bypass sender-domain verification.
- The website canonical domain is not implicitly reused as the email sender domain. Email DNS (SPF, DKIM and DMARC) is verified independently.
- Outbound sending remains gated until Vault credentials, provider health, Supabase Auth Send Email Hook URL/signing secret, sender verification and the signup/reset/invite/receipt/webhook journeys all pass.

## Safe domain-port procedure

1. Add the new hostname as a pending domain record.
2. Display the exact DNS records required by the selected DNS/mail/TLS adapters.
3. Verify ownership and mail authentication independently; provision TLS and the route.
4. Validate the new origin against public routes, authentication callbacks, CORS, redirects, signed media URLs, email links and webhook return URLs.
5. Run non-customer test journeys and verify logs/health.
6. Promote the new capability binding to active in runtime configuration.
7. Keep the old hostname as a verified alias/redirect during the drain window.
8. Retire the old binding only after dependencies and queued messages have drained.

The switch must be reversible by restoring the previous active binding. It must not require a code rebuild or a database reset.

## Current operational selection

| Capability | Current value | State |
|---|---|---|
| Email sender domain | `mail.degametv.com` | Verified; operational default |
| Alternate email sender domain | `mail.degame.tv` | Not yet verified; do not activate |
| Website canonical hostname | Runtime domain binding | Keep independent from sender domain |
| Email provider | Provider-registry binding | Replaceable; credentials remain in Vault |

This decision does not authorize sending customer email, changing DNS, switching the production sender, or deploying Supabase functions. Those actions remain behind their respective release/operation gates.

## Implementation acceptance

- Admin can add, verify, activate, disable, retire and restore a domain binding without a rebuild.
- The same control surface manages web, auth, email and asset purposes without duplicate registries.
- Provider keys can be replaced or removed from Vault without exposing secrets or changing source code.
- All absolute URLs are generated from runtime bindings; no hardcoded product hostname remains in application or email code.
- Switching between the verified `.com` sender and a subsequently verified `.tv` sender changes one active binding and does not require editing every template.
- Automated tests cover add → verify → activate → alias → rollback → retire, including auth redirects and email-link origins.
