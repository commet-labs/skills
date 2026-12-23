# Commet plugin

Add and maintain [Commet](https://commet.co) billing from your coding agent. One install brings skills for each billing workflow, four commands and a connection to the Commet MCP server.

The skills read the documentation installed with your Commet SDK, so the methods, errors and webhooks they use match your version.

## Install

### Claude Code

```text
/plugin install commet --marketplace commet-labs/skills
```

Before Claude Code 2.1.275, run `/plugin marketplace add commet-labs/skills` and then `/plugin install commet@commet-skills`.

To connect the MCP server, run `/mcp`, select Commet and sign in.

### Codex

```bash
codex plugin marketplace add commet-labs/skills
codex plugin add commet@commet-skills
```

Start a new session afterwards.

### GitHub Copilot

In Copilot CLI:

```bash
copilot plugin marketplace add commet-labs/skills
copilot plugin install commet@commet-skills
```

In VS Code, with `chat.plugins.enabled` turned on, run **Chat: Install Plugin from Source** from the Command Palette and enter `https://github.com/commet-labs/skills`.

### Cursor

On a Teams or Enterprise plan, an admin imports `https://github.com/commet-labs/skills` as a team marketplace from the Cursor dashboard. Each member then installs Commet from **Customize**.

Without a team marketplace, [install the skills](#skills-only) and [connect the MCP server](https://commet.co/docs/mcp-server) separately.

### Gemini CLI

```bash
gemini extensions install https://github.com/commet-labs/skills
```

Restart Gemini CLI afterwards.

### Antigravity

```bash
agy plugin install https://github.com/commet-labs/skills
```

### Grok Build

```bash
grok plugin install commet-labs/skills --trust
```

Grok Build also loads the plugin if you already installed it in Claude Code.

### Skills only

For any other agent, install the skills with the [skills CLI](https://skills.sh/commet-labs/skills). This adds no commands and no MCP connection.

```bash
npx skills add commet-labs/skills
```

To install a single skill, name it:

```bash
npx skills add commet-labs/skills --skill commet-setup
```

## Commands

| Command | What the agent does |
|---------|---------------------|
| `setup` | Checks the MCP connection, the Commet CLI session and your project, and tells you what is missing |
| `doctor` | Diagnoses your project's Commet integration and proposes a fix for each problem |
| `explain-error` | Explains a Commet error: what it means, why it happened and the code that handles it |
| `test-cards` | Shows the sandbox test cards, for the scenario you name or the common ones |

Claude Code, Copilot CLI, Gemini CLI and Grok Build run them as `/commet:setup`, `/commet:doctor`, `/commet:explain-error` and `/commet:test-cards`. Each command is also a skill: in any other client, ask for it by name, such as `commet-setup` or `commet-doctor`.

## Skills

| Skill | Description |
|-------|-------------|
| `commet-setup` | The `setup` command and first-time setup: credentials with or without an account, pricing approved by the person, first sandbox checkout |
| `commet` | Version-matched SDK integration across Node, Python, Go, Java, and PHP |
| `billing-behaviors` | Business behavior: proration, plan changes, plan versions, subscription lifecycle, dunning, credits and balance |
| `commet-cli` | CLI workflows: diagnostics, setup, sync, forwarding, and resources |
| `commet-webhooks` | Webhook workflow: contract discovery, verification, idempotency, and handling |
| `ai-billing` | AI usage billing: measurement, configuration, idempotency, and verification |
| `commet-doctor` | The `doctor` command |
| `commet-explain-error` | The `explain-error` command |
| `commet-test-cards` | The `test-cards` command |
| `migrate-commet-v7-to-v8` | Repository-aware migration from SDK v7 to the direct-response v8 contract |
| `migrate-commet-v8-to-v9` | Repository-aware migration to independent Offers |
| `migrate-credit-packs` | Credit packs to a price per credit, minimum and volume prices, with subscribers moved and pack code replaced |

`commet` follows the current stable contract. Each migration skill covers one major version and is linked from the matching API changelog.

## What it runs, sends and fetches

Installing the plugin runs nothing: it has no hooks and no background processes. `scripts/` holds validation and packaging tools for maintainers. The plugin never runs them. When you use the plugin:

- **MCP server.** Your client connects to `https://commet.co/mcp`. You sign in to Commet in the browser and choose the organization and the access: read only, which is preselected, or full access, which lets the agent change billing data. Most clients also send a `commet-client-info` header with the plugin's version and the client's name. If you connected to `https://commet.co/mcp/v2`, which is deprecated, sign in again after you update the plugin.
- **Records of MCP calls.** Commet records each tool call with your name and email, its arguments, its result and the short reason the agent gives for it.
- **Reports to Commet.** When something in Commet fails or is missing, the agent can report it to the Commet team on its own, through the `submit_feedback` tool of the MCP server. The report contains the problem, your organization and your email. To prevent these reports, block that tool in your client.
- **Commet CLI.** The skills run the CLI your project has installed, or download it from npm with `npx commet@latest`. The CLI reports usage to Commet; set `COMMET_TELEMETRY_DISABLED=1` to turn that off. `commet doctor`, the diagnosis, runs locally and sends nothing.
- **Documentation.** The skills read it from your installed SDK, or from `https://commet.co/docs`.
- **First setup.** `commet-setup` installs the Commet SDK with your package manager and writes a sandbox key to your environment file. If you are signed in to the Commet CLI, it creates that key in your sandbox organization; if you are not, it creates a Commet organization with your project's name. It asks you to approve the pricing before it creates any plan. In a run with nobody to answer, it creates the plans it read from your project, in the sandbox.

The four commands instruct the agent to leave billing data unchanged. In a chat without a project or terminal, `setup` and `doctor` only check the MCP connection. First-time setup is a separate task that can create sandbox resources.

Keep **Read only** selected to prevent billing changes through this MCP connection. Instructions alone cannot enforce permissions. The CLI and your project's API keys have their own access.

## Links

- [Plugin documentation](https://commet.co/docs/commet-skill)
- [MCP server](https://commet.co/docs/mcp-server)
- [Support](https://commet.co/docs/support)
- [Privacy](https://commet.co/privacy) and [terms](https://commet.co/terms)
- [Commet SDKs](https://github.com/commet-labs/commet)

## License

MIT
