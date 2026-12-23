# Commet plugin

Distribution repo for the Commet plugin: the skills, four commands and the MCP connection, installed from the repository root by every client. Merging to `main` publishes it, because clients install from `main`.

## Skills

- `skills/commet-setup/` — First-time setup: credentials with or without an account, approved pricing, first sandbox checkout. Also the `setup` command: what is connected and what is missing (served at commet.co/SKILL.md)
- `skills/commet/` — Core SDK integration across the Node, Python, Go, Java, and PHP SDKs and the Next.js, AI SDK, Better Auth, and CLI integrations
- `skills/billing-behaviors/` — Business logic rules for billing, proration, subscription changes, plan versions, dunning, credits, and balance
- `skills/commet-cli/` — CLI diagnostics, project setup and credentials, agent rules, linking, config sync, webhook forwarding, scaffolding, and resource commands
- `skills/commet-webhooks/` — Webhook setup, event handling, signature verification
- `skills/ai-billing/` — AI token billing, balance model, cost tracking with margins
- `skills/commet-doctor/` — The `doctor` command: diagnosis of a project's integration, with a proposed fix for each problem
- `skills/commet-explain-error/` — The `explain-error` command: an error's documentation, its cause and the code that handles it
- `skills/commet-test-cards/` — The `test-cards` command: the sandbox cards of the testing documentation
- `skills/migrate-commet-v7-to-v8/` — Repository-aware SDK v7 to v8 migration checklist
- `skills/migrate-commet-v8-to-v9/` — Repository-aware SDK v8 to v9 migration checklist: independent Offers and Markets, then the later v9 contract
- `skills/migrate-credit-packs/` — Credit packs to buying credits by quantity: price per credit, minimum and volume prices on a new plan version, subscribers moved, pack code replaced

## Files each client reads

| Client | Manifest | MCP configuration | Commands |
|--------|----------|-------------------|----------|
| Claude | `.claude-plugin/plugin.json` | `mcp/claude.json` | `commands/*.md` |
| Cursor | `.cursor-plugin/plugin.json` | `mcp/cursor.json` | `commands/*.md` |
| Grok Build | `plugin.json`, then `.grok-plugin/plugin.json` | `.mcp.json` | `commands/*.md` |
| Gemini CLI | `gemini-extension.json` | `gemini-extension.json` | `commands/commet/*.toml` |
| Antigravity | `.antigravity-plugin/plugin.json` | `mcp_config.json` | None: it uses the skills |
| Codex | `plugin.json` | `mcp.json` | None: it uses the skills |
| Codex without Agent Plugins support | `.codex-plugin/plugin.json` | `mcp/codex.json` | None: it uses the skills |
| Copilot CLI and VS Code | `plugin.json` | `mcp.json` | `com.github.copilot/commands/*.md` |

- `.claude-plugin/marketplace.json` serves Claude Code, Codex and Copilot. People install `commet@commet-skills`, so keep both names.
- `plugin.json` and `mcp.json` follow [Agent Plugins](https://agent-plugins.org/specification) 1.0.0. Codex rejects a later schema version.
- Every MCP configuration names its client in the `runtime` of the `commet-client-info` header, except `mcp.json`: Codex and Copilot share it, and without the header Commet records each one by the name it signs in with.
- Skills exist only in `skills/`. Each command names its skill, passes on the input and limits the scope of the request. Keep the workflow in the skill.
- The plugin has no hooks, agents or local servers.
- `.claude/CLAUDE.md` imports this file. Anthropic's validator warns about a `CLAUDE.md` in the plugin root and about symbolic links.
- The four commands are read-only for billing data. Keep the setup check separate from first-time sandbox provisioning. Only the MCP access grant enforces permissions on that connection.
- The README tells people everything the plugin runs, sends and fetches. Update that section in the same change that alters any of it.
- Neither the manifests nor the README name prices or say that Commet is free.
- Anthropic's directory holds a plugin for review when a bundled image's path appears outside the manifests and Markdown image syntax.

## Releases

- All manifests and `commet-client-info` headers share one version. Raise it in the change that alters what people install: clients offer an update only when it changes.
- Run `bash scripts/package-openai.sh` with Git, jq and zip to export the committed revision for [OpenAI](https://developers.openai.com/plugins/deploy/submission). The ZIP adds the OAuth settings to the MCP entry. Keep them out of the shared `mcp.json` because Copilot skips servers with that extension in Agent Plugins 1.0.0.
- After the merge, tag that commit `vX.Y.Z`. Do not create a GitHub release: Gemini CLI installs the latest release instead of `main`.

## Version policy

- `commet` documents only the current stable SDK and API contract.
- A major-version boundary gets its own `migrate-commet-vN-to-vN+1` skill linked from that release's changelog.
- Keep prior migration skills available for older integrations. Correct factual errors, but do not rewrite them into the next migration.

## Sources of truth

- Skills own workflows, safety boundaries, and behavioral knowledge that generated contracts cannot express.
- Exact SDK methods, types, errors, webhooks, examples, CLI capabilities, package versions, and API versions come from the documentation and manifests installed with each SDK.
- A skill must inspect the installed artifact before naming contract details. Node workflows also consume `commet doctor --output agent` when available.
- Do not add copied API, event, payload, error, test card, command, or package-version inventories to this repository.
- Any workflow with remote effects must require the exact organization and `sandbox` or `live` mode before execution.
- Run `node scripts/check-skills.mjs` after changing a skill, a command, a manifest or an MCP configuration.
