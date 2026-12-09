# Commet Skills

Distribution repo for Commet agent skills. Install with:

    npx skills add commet-labs/skills

## Skills

- `skills/commet-setup/` — First-time setup: credentials with or without an account, approved pricing, first sandbox checkout (served at commet.co/SKILL.md)
- `skills/commet/` — Core SDK integration across the Node, Python, Go, Java, and PHP SDKs and the Next.js, AI SDK, Better Auth, and CLI integrations
- `skills/billing-behaviors/` — Business logic rules for billing, proration, subscription changes, plan versions, dunning, credits, and balance
- `skills/commet-cli/` — CLI diagnostics, project setup and credentials, agent rules, linking, config sync, webhook forwarding, scaffolding, and resource commands
- `skills/commet-webhooks/` — Webhook setup, event handling, signature verification
- `skills/ai-billing/` — AI token billing, balance model, cost tracking with margins
- `skills/migrate-commet-v7-to-v8/` — Repository-aware SDK v7 to v8 migration checklist
- `skills/migrate-commet-v8-to-v9/` — Repository-aware SDK v8 to v9 migration checklist: independent Offers and Markets, then the later v9 contract
- `skills/migrate-credit-packs/` — Credit packs to buying credits by quantity: price per credit, minimum and volume prices on a new plan version, subscribers moved, pack code replaced

## Version policy

- `commet` documents only the current stable SDK and API contract.
- A major-version boundary gets its own `migrate-commet-vN-to-vN+1` skill linked from that release's changelog.
- Keep prior migration skills available for older integrations. Correct factual errors, but do not rewrite them into the next migration.

## Sources of truth

- Skills own workflows, safety boundaries, and behavioral knowledge that generated contracts cannot express.
- Exact SDK methods, types, errors, webhooks, examples, CLI capabilities, package versions, and API versions come from the documentation and manifests installed with each SDK.
- A skill must inspect the installed artifact before naming contract details. Node workflows also consume `commet doctor --output agent` when available.
- Do not add copied API, event, payload, error, command, or package-version inventories to this repository.
- Any workflow with remote effects must require the exact organization and `sandbox` or `live` mode before execution.
- Run `node scripts/check-skills.mjs` after changing a skill or its references.
- Keep the `version` in `plugin.json`, `.claude-plugin/plugin.json`, `.codex-plugin/plugin.json`, and `.cursor-plugin/plugin.json` equal and bump all four together; `scripts/check-skills.mjs` fails when they differ.
