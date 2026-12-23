---
name: commet-doctor
description: Diagnose a project's Commet integration without changing it, then propose a fix for each problem with its evidence. Covers packages, credentials, API version, checkout, access checks, usage, webhooks and error handling. Use when the person runs the doctor command, says that Commet billing, checkout, usage or webhooks do not work, asks what is wrong with their Commet integration, or wants it reviewed before going live.
---

# Commet doctor

Find what is wrong in a project's Commet integration, prove it and propose the fix. The diagnosis only reads: change code, configuration or anything in Commet after the person accepts a fix, not before.

When the person names a symptom ("webhooks do not arrive", "usage is not billed"), start with the checks that can explain it, then run the rest.

## No project or no terminal

In a client that cannot read the project's files or run commands, such as a chat, say that the diagnosis needs the project and that here you can only check the connection to Commet. Call `get_current_organization` as step 4 says, report the connection and stop there, even when the person names a symptom: without the project, any cause would be a guess. If they have the error itself, offer the `commet-explain-error` skill, which works without a project.

## 1. Find the integration

Read the dependency manifests and lockfiles for every Commet SDK, integration package and the CLI, and search the code for Commet imports, direct calls to `commet.co/api` and pinned API or webhook versions. If nothing uses Commet, say so, offer the `commet-setup` skill and stop.

## 2. Check the installation

**Node.** From the project root, run the CLI the project has installed:

```bash
npx --no-install commet doctor --output agent
```

When it has none, run `npx commet@latest doctor --output agent`, which downloads the published CLI without adding it to the project. Either way `commet doctor --output agent` is local and read-only. Parse the JSON even when the command exits non-zero: each check has a `code`, a `status`, its `evidence`, and for a problem its `impact` and `action`. Every check that is not `pass` is a finding.

**Python, Go, Java and PHP.** Doctor does not apply. Check by hand that the SDK is declared and installed at the same version, that its documentation came with it, and that the environment defines `COMMET_API_KEY`.

Report the names of environment variables, never their values.

## 3. Review the code

Resolve `docs/manifest.json` from the installed SDK (the `commet` skill lists where each language installs it), read its entrypoint and only the references for the calls this project makes. That documentation is the contract: judge the code against it, not against memory. Look at:

- **Credentials.** The key is read from the environment, only on the server, from a file Git ignores. A key in code, in a public variable or in the client bundle is a finding.
- **Sandbox and live.** Development and preview environments use a sandbox key. Read only the prefix: `ck_live_` or `rk_live_` outside production is a finding.
- **Customers.** Each user or account of the app maps to one Commet customer, keyed by the app's own ID.
- **Checkout.** The code handles a subscription with no checkout URL (a free plan, or a trial with no payment method) and a customer who already has a subscription.
- **Access.** The app asks Commet whether a customer can use a feature instead of keeping its own copy, and handles the fallback answer the SDK gives when Commet does not respond.
- **Usage.** Usage is reported where it happens, with an identity that stays the same when the call is retried, and a failed report is noticed. For AI tokens, apply the `ai-billing` skill.
- **Webhooks.** The signature is verified on the untouched body, a repeated delivery does no harm, and the endpoint receives every event the code handles. Apply the `commet-webhooks` skill.
- **Errors.** Failures are handled by their `code`, the request ID is kept, and a retried write reuses its idempotency key.
- **Contract.** Every operation, field and event the code uses exists in the installed documentation.

A finding needs evidence: a file and line, a check's code or a response. Leave out what you could not confirm, or list it as unconfirmed.

## 4. Check the connection to Commet

Call the Commet MCP tool `get_current_organization`. It is read-only and answers with the organization of the connection and whether it is `sandbox` or `live`. If the tool is missing or asks to sign in, the MCP is not connected: say so and tell the person how to sign in from their client.

With the MCP connected, and only when it is the organization this project uses, also check that every plan and feature code written in the project exists there, using the MCP's read-only operations. If the project is linked to a different organization than the MCP, that is a finding.

## 5. Report and propose

Open with the result in one sentence. Then one entry per problem, the most serious first: what charges wrong or blocks a paying customer, then what breaks, then the rest. Each entry says what is wrong, the evidence, what it causes and the exact fix (the code to change or the command to run). Close with what is fine in one line, and what you could not check and why.

Ask which fixes to apply. If the person already asked you to fix what you find, apply the fixes to the code, then repeat the checks that failed and run the project's typecheck and tests.

A fix that changes something in Commet (a plan, a price, a webhook endpoint, a subscription) is only for a `sandbox` organization: name the organization and the change, and make it once the person approves it. A new webhook endpoint returns its signing secret only once: write it to the project's environment file, asking first when the variable already has a value, and never show it. Never create, change or delete anything in a `live` organization here, even when the person asks for it or approves it. Give them the exact change to make in the Commet dashboard.
