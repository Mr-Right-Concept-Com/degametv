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
