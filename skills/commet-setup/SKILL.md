---
name: commet-setup
description: First-time Commet setup. Get sandbox credentials with or without a Commet account, turn the person's pricing into Commet plans once they approve it, wire the first checkout with the installed SDK and verify it in sandbox. Use when the person pastes the Commet setup prompt (commet.co/SKILL.md), asks to add Commet, billing, subscriptions, usage-based pricing or a checkout to a project, or starts a new project with Commet. If the project already integrates Commet, use the `commet` skill instead.
---

# Commet setup

Take the person from "I want to charge for this" to a sandbox checkout URL created by their own app, with as few steps for them as possible. You run the whole flow. Ask only where this skill says to ask.

Commet is plan-first: a customer subscribes to a plan, and the plan says what they pay and what they can use. Everything here happens in a Commet **sandbox**: test money, test cards, nothing charged for real. Moving to **live** is the person's decision, made later from the dashboard.

## Ground rules

These hold for the whole run.

- **Sandbox only.** Never create, change or charge anything in live, never ask for a live key, and never write one into the project.
- **Never show a key.** API keys go into the project's environment file and nowhere else: not in your messages, commands, logs, commits or code.
- **Never invent a price.** Prices come from the project or from the person.
- **One confirmation.** Before creating plans, show the person the pricing you understood and wait for an OK. Decide everything else yourself.
- **Do not replace billing that already exists** without the person's approval.
- **Two tries, then stop.** If a step fails twice, stop and tell the person what failed, what you tried and what they can do.
- **Nobody answering.** In a run without a person (a script, CI, an evaluation), take the default this skill names, keep going, and list each default you took in your final message.

Talk to the person in their language, in plain words. They care about what their customers will pay, not about Commet's internals.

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
- **No key.** From the project root run:

  ```bash
  npx commet@latest init --output agent
  ```

  It uses a key already in the environment, otherwise the person's Commet CLI session, otherwise it creates a new Commet organization with no account and writes its sandbox key. Read its JSON: it names the environment file it wrote and, when it created an organization, the claim link. Do not ask the person whether they have an account first.

After either case, run from the project root:

```bash
npx commet@latest doctor --output agent
```

This is `commet doctor --output agent` from the CLI. Parse the JSON even when it exits non-zero and fix what it reports before going on. Never print the values it hides.

**Target.** The key from the prompt, or the organization `init` reports, is the only organization you act on, in **sandbox** mode. Say it once before your first change in Commet ("I'll set this up in the sandbox of <organization>"). If the only key you have was already in the environment, ask the person which organization and mode it belongs to before any change in Commet; never infer the mode from the key's prefix.

## 4. Install the SDK and read its documentation

Install the Commet SDK for the project's language (and the framework integration when there is one, such as `@commet/next` for Next.js). Then read the documentation installed with it: resolve `docs/manifest.json` from the installed package, read its entrypoint and only the documents the task needs. The `commet` skill lists where each language installs it. The installed documentation is the contract: use only operations and fields it names.

Then read the framework's quickstart, `https://commet.co/docs/integrate-with-<framework>.md` (for example `integrate-with-nextjs.md`, `integrate-with-fastapi.md`). When no quickstart matches the framework, read the one for the language.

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
| Prepaid money spent on AI usage | Balance: the plan includes balance that AI usage draws down |
| A limit, such as projects or domains | A quota feature |
| A yes/no capability | A boolean feature |
| A free trial | Trial days on the plan's price |
| Extras bought on top | Add-ons |
| A different price per country | Regional prices |

Usage, credits and balance are separate ways for a plan to consume; one plan uses only one of them. The `billing-behaviors` skill explains what each one does at renewal, on upgrades and when it runs out.

**Confirm it.** Show one short table: plan, price, interval, what it includes, what it charges per use, trial. Ask whether to create it in their sandbox, and wait for an OK. Apply their corrections and show it again only if they changed something. When nobody can answer, create what you read from the project.

If something in their pricing cannot be expressed in Commet, say exactly what and ask how to handle it. Never approximate it silently.

**Create it** in the sandbox through the public API with the key in the environment, using the operations named in the installed documentation (or the Commet MCP tools when the Commet MCP is connected; they are the same operations). Create the features first. Create each plan, put its prices and features in a draft, and publish the draft once, so each plan starts with a single version. Do not use `commet.config.ts` or `commet push` for a first setup.

## 6. Wire the first checkout

Add the smallest code path the quickstart describes, in the project's own style:

1. Create or find the Commet customer for the app's user, keyed by the app's own user ID.
2. Create a subscription to a plan and return its checkout URL.
3. When the plan consumes usage, credits or balance, add one call where the product consumes it (track usage, or check feature access before an action).

Keep the key on the server. Webhooks are optional for a first checkout; mention them as a next step and set them up only when the person asks.

## 7. Verify

1. `npx commet@latest doctor --output agent` passes, or report what it still flags.
2. The project builds, typechecks and passes its tests.
3. Run the app or a short script that imports the app's own billing code, and get a checkout URL from the sandbox. Open it only if you can; it is enough that the app produced it.

## 8. Hand off

End with a short message in the person's language:

- what you changed (files) and the plans you created;
- the sandbox checkout URL and how to pay it: card `4242 4242 4242 4242`, any future expiry such as `12/34`, CVC `123`;
- when `init` created the organization, the claim link: they open it, sign in or sign up, and the organization becomes theirs (the link expires; `npx commet@latest init` prints a fresh one). Never open or claim it yourself;
- every default you took because nobody answered;
- what comes next: connecting the Commet MCP, webhooks, and going live from the dashboard when they are ready.
