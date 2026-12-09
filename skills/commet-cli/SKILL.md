---
name: commet-cli
description: Operate the installed Commet CLI for project setup, local diagnostics, agent rules, organization linking, configuration sync, webhook forwarding, scaffolding, and resource commands. Use the CLI's installed capabilities and version-matched documentation instead of a copied command inventory, and require explicit organization and sandbox or live context before remote effects.
---

# Commet CLI

Use the installed CLI as the command contract. Do not rely on a command or flag list embedded in this skill.

## Inspect first

1. Resolve the executable the project actually uses and record its version.
2. Run `commet --output agent` for the installed capability manifest and `commet <command> --help` for the exact command being considered.
3. When `@commet/node` or another Node integration is installed, read `node_modules/@commet/node/docs/manifest.json`, its entrypoint, and the installed CLI documentation it indexes.
4. Run `commet doctor --output agent` from the project root and address failed package, documentation, compatibility, API-version, or project-context checks before changing the integration.

If the installed CLI does not expose a command or flag, do not substitute one from this skill, training data, or the latest website.

## Choose the workflow

- For local diagnosis, run doctor and report its structured evidence without printing secret values.
- For agent instructions, use the installed `agents` capability. Setup mutates repository files, so run it only when the user explicitly asks.
- For configuration sync, inspect the installed pull or push capability, preview the exact diff when supported, and preserve project-owned configuration. Pushing plan changes publishes a new plan version for new subscribers and moves no existing subscriber; say so in the preview before a live push. Push then points to the move commands below for existing subscribers.
- For webhook forwarding, confirm the local destination, requested event scope, and process lifetime before starting it.
- For scaffolding, confirm the destination directory and organization context before creating files or remote resources.
- For first-time credentials, `init` resolves a key without asking: a key already in the environment changes nothing remote, a CLI session uses that account's sandbox, and otherwise it creates a new organization with no account, writes only its sandbox key and prints a claim link. Creating that new organization touches no existing organization, so it needs no confirmation; never run `init` to switch an existing project to another organization. When a CLI session has several sandbox organizations, a non-interactive `init` fails with `organization_required` and lists their slugs: ask the user which one, then rerun with `--org <slug>`. The `commet-setup` skill drives this flow.
- For resource operations, derive resources, actions, parameters, and output format from the installed capability manifest and help output. Plan edit commands publish a new version and move nobody. Moving subscribers is a separate, billing-affecting effect: recent CLIs move them when publishing a draft with a move other than keep, with a plan move command, and with a subscription version change command (check `commet --output agent` for the installed names). Before running one, ask whether existing subscribers stay, move at their next renewal, or move now, and run the command's preview first when it has one. If the installed CLI exposes no move command, moving subscribers goes through the dashboard, the API, or MCP.

## Guard effects

Before a command that writes local files, state the exact target and require the user's request to authorize that local mutation.

Before a command that links a project, pushes configuration, creates or mutates a remote resource, or forwards remote events:

1. State whether the effect is remote or both local and remote.
2. Require the exact organization and `sandbox` or `live` mode. Use a passing `PROJECT_CONTEXT_VALID` doctor check when doctor reports one; doctor reports it only for a project linked with `.commet/config.json`, so otherwise get the organization and mode from the user.
3. Show the documented preview or dry run when the installed command supports one.
4. Do not perform a live write unless the user's request explicitly authorizes it.

Authentication commands may open a browser or store credentials. Explain that effect before running them. Never print credentials or secret values, and never invent a non-interactive flag that the installed CLI does not advertise.

## Verify

After the requested operation, use structured output or a documented read command to verify the result. For repository writes, show the resulting diff and preserve unrelated user changes.
