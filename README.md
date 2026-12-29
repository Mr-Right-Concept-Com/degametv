# DeGame

**Primary domain:** https://degame.tv  
**Product experience:** The Premiere Night  
**Positioning:** A unified digital entertainment, virtual cinema, live-broadcasting and creator-economy platform.

> The repository slug `degametv` is a technical identifier. The canonical public product name is **DeGame**.

## Product control documents

Before changing product scope, UX, architecture or implementation, read the [Governance Control Index](docs/governance/CONTROL_INDEX.md). It links the founder-approved product specification, design system, competitor benchmark, architecture contracts, ADRs, roadmap, ordered queue, state, evidence ledger and verification protocol.

Core specifications:
- [Master Product Specification](docs/product/MASTER_PRODUCT_SPEC.md)
- [The Premiere Night Design System](docs/product/DESIGN_SYSTEM_PREMIERE_NIGHT.md)
- [Competitor Benchmark and DeGame USP](docs/product/COMPETITOR_BENCHMARK.md)
- [Architecture and Domain Contracts](docs/product/ARCHITECTURE_DOMAIN_CONTRACTS.md)
- [Autonomous Engineering Master Prompt](docs/MASTER_PROMPT.md)

**Governance rule:** documentation describes the target; it does not certify implementation. Use the ordered queue, inspect existing code/schema before changes, and record exact-commit T1/T2 evidence.

## Project information

This repository was initially scaffolded with Lovable. Existing Lovable integration and deployment workflows should be preserved only where they are still configured and useful. Do not rely on placeholder project IDs or assume a deployment is live without verification.

## Local development

Use the package manager and commands declared by the current lockfile, `package.json`, build standards and CI. Do not assume install/build/test commands without inspecting the repository.

Typical Vite workflow, subject to current scripts:
```sh
npm install
npm run dev
```

## Product governance

- [Control Index](docs/governance/CONTROL_INDEX.md)
- [Product Constitution](docs/governance/PRODUCT_CONSTITUTION.md)
- [ADR Register](docs/governance/ADR_REGISTER.md)
- [Verification Protocol](docs/governance/VERIFICATION_PROTOCOL.md)
- [Roadmap](docs/governance/ROADMAP.md)
- [Ordered Queue](docs/governance/QUEUE.md)
- [Development State](docs/governance/STATE.md)
- [Evidence Ledger](docs/governance/LEDGER.md)
- [Navigation and Implementation Map](docs/governance/NAV_MAP.md)

Root `AGENTS.md` is the agent-discovery entry point. All AI coding agents must read `docs/MASTER_PROMPT.md` and the complete product governance control set before acting.


## Mandatory engineering rule — ADR-017

Every implementation slice must pass the independent T1–T5 + PostgreSQL verification protocol before the next slice begins. GitHub Actions/OIDC, Vercel and third-party CI/deployment statuses are not acceptance authority. This rule applies to every contributor and AI agent until the founder explicitly declares DeGame launched and supersedes ADR-017. Read [ADR-017](docs/governance/ADR_REGISTER.md#adr-017--independent-t1t5--postgresql-verification-ci-is-non-authoritative), [Verification Protocol](docs/governance/VERIFICATION_PROTOCOL.md), [AGENTS.md](AGENTS.md) and [agent.md](agent.md).


## FOUNDER BRAND DIRECTION — DeGame Brand System v1.0 (2026-12-29)

The founder supplied DeGame Brand Guidelines v1.0 (Draft for Approval), logo pack, social-square pack and four landscape/portrait logo-intro videos. The canonical brand line is **Entertainment Without Boundaries.** DeGame is a Content & Entertainment Platform, not a filmmakers' platform. The promise is **Create. Share. Discover. Experience. Earn.**

### Visual identity
- Midnight Black `#080808`, Charcoal `#171717`, Pure White `#FFFFFF`, Soft Grey `#A1A1AA`, Marquee Gold `#FFB400`, Live Red `#ED1C18`.
- Gold is the primary action/highlight colour. Live Red is reserved for LIVE status, the logo dot outline and recording states; it is not a general primary action or brand fill.
- Poppins is the recommended display/body family. Use the supplied custom wordmark unchanged; never recreate it with a font.
- Use supplied wordmark on headers, supplied `de` mark for compact/icon surfaces. Never show both together in one lockup. No stretching, recolouring, rotation, cropping, shadow or redraw.
- Brand divisions use DeGame + one word (DeGame Live, Cinema, Studio, Discover, Community, Events, Business); no separate division logos.

### Whole-platform application
Branding applies to public pages, navigation, authentication, onboarding, viewer/creator dashboards, Creator Studio, Pages, Live, Events and scheduled countdowns, Cinema, Discover, ticketing/checkout, My Seats, wallet, Inbox, community, Admin/Admin Vault, email/notifications, SEO/Open Graph, error/loading/empty states, mobile and PWA/native experiences.

### Central configurable Brand System
The versioned `platform_branding_registry` is the single source of truth. Authorised platform administrators change platform name, tagline, logos (dark/light wordmark and mark), favicon, PWA icon, social image, primary/accent/live/background/surface/text/muted colours, display/body fonts, support identity and host metadata through Admin. Updates are capability-gated, version-checked and audited; supported runtime changes propagate without rebuilding. Tenant profiles inherit DeGame unless explicitly overridden. Asset URLs must resolve before publishing; URL fields do not upload files. DNS/TLS and provider routing remain separate controls.

### Source status and release boundary
- Official SVG wordmark/mark/favicon/app-icon assets are mirrored in `public/brand/`.
- Web CSS, Tailwind, runtime BrandingProvider, Admin Brand Profiles, PWA manifest and manifest endpoint have source updates to align with the supplied identity.
- Expo/native palette defaults have been aligned to the same core palette.
- Runtime database configuration, capability-backed admin CRUD, all-surface visual QA, native runtime loading, production deployment and installed-PWA refresh are not certified by these source commits. Reconcile the existing branding capability migration and live registry before claiming production readiness. Do not apply DDL or deploy as part of this documentation decision.
- The supplied guide is marked Draft for Approval; founder approval is required before treating v1.0 as an immutable production standard.


## Brand

**DeGame — Entertainment Without Boundaries.** DeGame is a content and entertainment platform where anyone can create, share, discover, experience and earn. The approved design direction and programmable runtime brand contract are documented in `docs/brand/`. Supplied official wordmark, mark, favicon and app-icon SVGs are under `public/brand/`. Brand changes should be made through authorised Admin Brand Profiles, not by hardcoding styles into individual components.
