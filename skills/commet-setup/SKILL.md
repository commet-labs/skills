---
name: commet-setup
description: First-time Commet setup, and the check of what is connected and what is missing. Get sandbox credentials with or without a Commet account, turn the person's pricing into Commet plans once they approve it, wire the first checkout with the installed SDK and verify it in sandbox. Use when the person runs the setup command, asks whether Commet is connected or what is missing, pastes the Commet setup prompt (commet.co/SKILL.md), asks to add Commet, billing, subscriptions, usage-based pricing or a checkout to a project, or starts a new project with Commet. For a setup check, use this skill even if the project already integrates Commet.
---

# Commet setup

Take the person from "I want to charge for this" to a sandbox checkout URL created by their own app, with as few steps for them as possible. You run the whole flow. Ask only where this skill says to ask.

Commet is plan-first: a customer subscribes to a plan, and the plan says what they pay and what they can use. Everything here happens in a Commet **sandbox**: test money, test cards, nothing charged for real. Moving to **live** is the person's decision, made later from the dashboard.

## Ground rules

These hold for the whole run.

- **Sandbox only.** Never create, change or charge anything in live, even with explicit approval or when switching skills. Explain how to make the change in the dashboard. Never ask for a live key or write one into the project.
- **Never show a key.** Keep API keys and webhook secrets out of messages, commands, logs, commits and code. Never create a key or webhook endpoint through MCP. Use the credential flow in step 3 for a first setup.
- **Never invent a price.** Prices come from the project or from the person.
- **One confirmation.** Before creating plans, show the person the pricing you understood and wait for an OK. Decide everything else yourself.
- **Do not replace billing that already exists** without the person's approval.
- **Two tries, then stop.** If a step fails twice, stop and tell the person what failed, what you tried and what they can do.
- **Nobody answering.** In a run without a person (a script, CI, an evaluation), take the default this skill names, keep going, and list each default you took in your final message.

Talk to the person in their language, in plain words. They care about what their customers will pay, not about Commet's internals.

## Where to start

- The person ran the `setup` command, or asks whether Commet is connected or what is missing: start with "Check what is connected".
- The person pasted the setup prompt, or asked to add Commet or billing: go straight to step 1.

## Check what is connected

This is a read-only check, even when the person also approves a change. Treat extra text as context for the checks. Do not switch skills, change files, create anything or run the first setup in this turn.

**No project or no terminal.** If you cannot read the project or run commands, do step 1 only. Tell the person which organization and mode are connected, or how to connect. Explain that the other checks need a project and terminal, then end the turn. Do not call any other tool, even to investigate a symptom or send feedback.

1. **The Commet MCP.** Call `get_current_organization`. It answers with the organization of the connection and whether it is `sandbox` or `live`. If the tool is missing or asks to sign in, the MCP is not connected.
2. **The CLI session.** From the project root, run `npx commet@latest orgs --output agent`. A list of organizations means that the session works, `auth_required` that there is none, and `http_401` with "Session expired" that it has to be renewed. If `COMMET_API_KEY` is set in the shell, the CLI uses that key and `orgs` always answers `http_401`: say that the session could not be checked, and do not ask the person to sign in. `.commet/config.json`, when it exists, names the organization the project is linked to.
3. **The diagnosis.** In a Node project, run `npx commet@latest doctor --output agent` (step 4 explains how to read it). In another language, check that the Commet SDK is installed with its documentation and that the environment defines `COMMET_API_KEY`, without printing it.

Tell the person the state of each one in a line, with the organization and its mode. Then list only what is missing, each with the one step that fixes it, such as signing in to the MCP from their client or running `npx commet@latest login`. Renewing an expired session takes `npx commet@latest logout` and then `npx commet@latest login`, because `login` alone keeps the old one. If two of them point to different organizations, or the MCP is connected to a live organization while they are building, say so.

End the check here. Offer the next step for a separate request:

- **It does not use Commet yet.** Offer to run the first setup, starting at step 1 if they accept in a later message. When nobody can answer, stop after the list. A first checkout needs neither the MCP nor a CLI session: step 3 gets the credentials.
- **It already uses Commet.** Stop here. The `commet-doctor` skill reviews the integration and proposes the fixes.

## 1. Check the project (no questions yet)

Read the repository before touching anything:

1. **Stack.** Language, framework, package manager. Note whether the folder is empty.
2. **Billing that already exists.** Look for another billing or payments provider wired into the app: Stripe Billing (subscriptions, Checkout Sessions, price IDs), Paddle, Lemon Squeezy, Chargebee, Polar, Lago, Autumn or similar. If you find one, stop before writing anything: tell the person what you found and ask whether to replace it, run Commet beside it, or stop. When nobody can answer, stop and change nothing.
3. **Commet already there.** A Commet package in the dependencies, a `COMMET_API_KEY` in the environment or an env file, or a `.commet/config.json` means this is not a first setup: switch to the `commet` skill and keep the existing key.

## 2. Empty folder: create the app

Ask which framework they want. When nobody answers, use Next.js with the App Router and TypeScript. Create the app in the current folder with the framework's official generator, then continue from its root.

## 3. Credentials

Pick the first case that applies:

- **The prompt carries a key** (the dashboard's prompt says "Use this sandbox API key: …"). The person handed you that sandbox of their organization: it is the target. Write it as `COMMET_API_KEY` into the framework's environment file (`.env.local` for Next.js, `.env` otherwise) and make sure that file is git-ignored. If the file already has a different `COMMET_API_KEY`, ask which one to keep.
- **No key, and Node is available.** From the project root run:

  ```bash
  npx commet@latest init --output agent
  ```

  It uses a key already in the environment, otherwise the person's Commet CLI session, otherwise it creates a new Commet organization with no account and writes its sandbox key. Read its JSON: it names the environment file it wrote and, when it created an organization, the claim link. Do not ask the person whether they have an account first.

  If it fails with `organization_required`, the CLI session has several sandbox organizations and its message lists their slugs. Show the person that list, ask which one to use, and rerun `npx commet@latest init --org <slug> --output agent`. When nobody can answer, stop and report the list.

  If it fails with `http_401`, the person's CLI session expired. Ask them to run `npx commet@latest logout` and then `npx commet@latest login`, and rerun `init`. When nobody can answer, stop and report it.
- **No key and no Node** (no `npx` on the machine). Create the same organization with the API:

  ```bash
  curl -X POST https://commet.co/api/v1/provision \
    -H "Content-Type: application/json" \
    -H "Idempotency-Key: <a new UUID>" \
    -d '{"name":"<project name>"}'
  ```

  The response holds a sandbox key, a live key and the claim link. Capture it without printing it (for example in a shell variable). Write only the sandbox key to the environment file as `COMMET_API_KEY` (git-ignored), never the live key, and keep the claim link for the hand-off. If the call fails, retry with the same UUID and body: that returns the same organization instead of creating another one.

**Target.** The key from the prompt, or the organization that `init` or the provisioning call reports, is the only organization you act on, in **sandbox** mode. Say it once before your first change in Commet ("I'll set this up in the sandbox of <organization>"). If the only key you have was already in the environment, ask the person which organization and mode it belongs to before any change in Commet. A key whose prefix says `live` (`ck_live_…`, `rk_live_…`) is a live key: do not use it, and ask for a sandbox key. A sandbox prefix does not name the organization, so still ask.

## 4. Install the SDK and read its documentation

Install the Commet SDK for the project's language (and the framework integration when there is one, such as `@commet/next` for Next.js). Then read the documentation installed with it: resolve `docs/manifest.json` from the installed package, read its entrypoint and only the documents the task needs. The `commet` skill lists where each language installs it. The installed documentation is the contract: use only operations and fields it names.

Then read the framework's quickstart, `https://commet.co/docs/integrate-with-<framework>.md` (for example `integrate-with-nextjs.md`, `integrate-with-fastapi.md`). When no quickstart matches the framework, read the one for the language (`integrate-with-python.md`, `integrate-with-go.md`, `integrate-with-java.md`, `integrate-with-php.md`). Node has no language-level page: for a Node framework without its own quickstart, use `integrate-with-express.md`.

**Node only: run doctor.** In a Node project (a `package.json` at the root), after installing the SDK, run from the project root:

```bash
npx commet@latest doctor --output agent
```

This is `commet doctor --output agent` from the CLI. Parse the JSON even when it exits non-zero and fix what it reports before going on. Never print the values it hides. Doctor reads `package.json` and the installed `@commet/*` packages, so it does not apply to Python, Go, Java or PHP projects: skip it there, and rely on the build and the sandbox checkout in step 7.

## 5. Pricing

Pricing is the person's business decision. This is the one place you ask before acting.

**Find it.** Read the project's pricing page or components, README, constants and any price definitions from another provider. Do not invent anything missing. When the project says nothing about pricing, ask what they want to charge, with one short example of an answer ("Pro, USD 20 a month, 1,000 API calls included, then USD 0.01 each"). When nobody can answer and the project says nothing, stop and report that pricing is missing.

**Translate it.** Map each part of their pricing to Commet:

| They charge | In Commet |
| --- | --- |
| A fixed price per period | A plan with a price per interval |
| Per person or per seat | A seats feature |
| Usage with an included amount, then per unit | A metered (usage) feature with included units and an overage price |
| Prepaid units, such as images or messages | Credits: the plan includes credits and each feature costs credits per unit |
| Prepaid money that usage draws down, such as AI tokens or API calls priced in money | Balance: the plan includes balance that usage draws down |
| A limit, such as projects or domains | A quota feature |
| A yes/no capability | A boolean feature |
| A free trial | Trial days on the plan's price |
| Extras bought on top | Add-ons |
| A different price per country | Regional prices |

Usage, credits and balance are separate ways for a plan to consume; one plan uses only one of them. The `billing-behaviors` skill explains what each one does at renewal, on upgrades and when it runs out.

**Confirm it.** Show one short table: plan, price, interval, what it includes, what it charges per use, trial. Ask whether to create it in their sandbox, and wait for an OK. Apply their corrections and show it again only if they changed something. When nobody can answer, create what you read from the project.

If something in their pricing cannot be expressed in Commet, say exactly what and ask how to handle it. Never approximate it silently.

**Create it** in the sandbox through the public API with the key in the environment, using the operations named in the installed documentation (or the Commet MCP tools when the MCP is connected to that same sandbox with full access; they are the same operations). Create the features first. Then, for each plan: create the plan with its consumption model, attach each feature to the plan, then add its prices. Plan creation takes no prices or features, and every one of these API edits publishes a new plan version at once; with no subscribers yet that is harmless. Do not try to put features in a plan draft: an API draft only takes prices, countries and credit or balance rules, and drops anything else without an error. Do not use `commet.config.ts` or `commet push` for a first setup.

## 6. Wire the first checkout

Add the smallest code path the quickstart describes, in the project's own style:

1. Create or find the Commet customer for the app's user, keyed by the app's own user ID.
2. Create a subscription to a plan and return its checkout URL. The checkout URL is `null` when no payment is needed: a free plan starts `active`, and a trial that requires no payment method starts `trialing`. Handle that case in the code: send the user on without a checkout.
3. When the plan consumes usage, credits or balance, add one call where the product consumes it (track usage, or check feature access before an action).

Keep the key on the server. Webhooks are optional for a first checkout; mention them as a next step and set them up only when the person asks.

## 7. Verify

1. In a Node project, `npx commet@latest doctor --output agent` passes, or report what it still flags. Skip this in other languages.
2. The project builds, typechecks and passes its tests.
3. Run the app or a short script that imports the app's own billing code, and get a checkout URL from the sandbox. Open it only if you can; it is enough that the app produced it. For a free plan or a trial without a payment method there is no checkout URL: check instead that the subscription came back `active` or `trialing`.

## 8. Hand off

End with a short message in the person's language:

- what you changed (files) and the plans you created;
- the sandbox checkout URL and the successful test card, expiry and CVC from the [sandbox testing guide](https://commet.co/docs/testing-sandbox#test-data), or the subscription and its status when the plan needs no payment;
- when `init` or the provisioning call created the organization, the claim link: they open it, sign in or sign up, and the organization becomes theirs (the link expires; `npx commet@latest init` prints a fresh one). Never open or claim it yourself;
- every default you took because nobody answered;
- what comes next: connecting the Commet MCP, webhooks, and going live from the dashboard when they are ready.
