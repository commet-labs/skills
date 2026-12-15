---
name: migrate-commet-v8-to-v9
description: Migrate a Commet integration from SDK v8 and API 2026-07-24 to SDK v9 across Node, Python, Go, Java, or PHP. Use the versioned changelog and the target SDK's installed documentation to preserve Offer selection and remove calls to retired Markets.
---

# Migrate Commet v8 to v9

Use the versioned changelog as the boundary definition:
https://commet.co/changelog/independent-offers-and-markets

This skill sequences the migration. It does not duplicate the changelog's method, field, route, CLI, or response inventory.

The changelog covers the 2026-07-31 boundary, where SDK v9.0.0 started. Current v9 releases pin API 2026-08-27 and changed more after the changelog; step 3 lists those changes. The installed SDK's `docs/manifest.json` names the API version it pins.

## 1. Confirm the boundary

Inspect dependency manifests, lockfiles, imports, SDK calls, raw REST requests, webhook handlers, CLI use, explicit API or webhook pins, and every Offer or Market selection path across Node, Python, Go, Java, and PHP project files.

Confirm that the active integration is on the v8 to v9 boundary. Classify how each Offer is selected from existing behavior and persisted inputs; do not infer the selection channel from an Offer's phase shape.

## 2. Install and read the target contract

Upgrade only the active language SDK to its v9 major using that ecosystem's package manager. Resolve `docs/manifest.json` from the installed target artifact, read its entrypoint, and use its generated reference and types for every replacement. Upgrade Node integration packages only to releases whose installed peer ranges support the selected `@commet/node` version.

When Node is present, run `commet doctor --output agent` after installing and resolve failed package, documentation, compatibility, API-version, or project-context checks.

Read the versioned changelog for the Offer and Market differences, and the installed target documentation for everything after them. Do not preserve removed v8 namespaces, request fields, routes, or response fields through handwritten aliases; the versioned server contract owns compatibility for clients that remain pinned.

## 3. Migrate one concern at a time

1. Update imports, client initialization, and compatible integration packages.
2. Replace each Offer, subscription application, raw request, and CLI call using the target installed contract and changelog.
3. Preserve existing automatic, direct, or promo-code selection behavior explicitly.
4. Update API and webhook pins only for consumers included in this migration.
5. Compile or typecheck after each coherent concern so target-SDK errors drive the remaining work.

Do not change Offer strategy, pricing, or customer eligibility merely because the target contract supports another model.

Markets and price variants have been retired across API versions. Remove Market lookups and writes, including CLI calls, even if the installed SDK still exposes them. Stop sending Market overrides and variant IDs. Use the base price ID returned by the subscription when the integration tracks a selected price. Check that the plan version already has the intended country prices before changing checkout logic.

Offers no longer accept trials. The API rejects an Offer create or update that has a `free_trial` phase, on every API version, and `@commet/node` 9.8.0 removed the phase type. The changelog still shows Offers with a `free_trial` phase; do not copy that. When the project's Offer, or its legacy introductory offer, has a trial, move the trial to the plan price (trial days, and whether the trial requires a payment method; a subscription can override the days or skip the trial) and keep only discount phases in the Offer.

Later v9 releases, and the API 2026-08-27 they pin, also changed contracts that the changelog does not list. Check the project for each one:

- **Paused subscriptions.** Subscriptions can be `paused` and invoices can have the `resume` type. `paused` grants no feature access. Exhaustive switches on subscription status or invoice type must handle the new values.
- **Invoice status.** `invoices.updateStatus` is deprecated: the API answers `410` and never changes the invoice. Replace each call with reactivating the past-due subscription or sending the customer a recovery link; an invoice is paid when its charge settles.
- **Plan grants.** `customers.createPlanGrant` takes `subscriptionId` instead of `billingInterval`, and plan grants add no invoice line.
- **Webhooks.** An endpoint receives an event only when its API version (its own pin, else the organization's) is at least the version that introduced that event. An endpoint left on 2026-07-24 never receives the plan grant or pause events, and one on 2026-07-31 never receives the pause events, even when it lists them.

If the integration must stay on API 2026-07-31, pin that version explicitly and say so in the result.

## 4. Guard remote verification

Repository migration is local. Before exercising a remote request or CLI mutation, state the exact organization and `sandbox` or `live` mode. Use a passing `PROJECT_CONTEXT_VALID` doctor check in Node projects; otherwise require explicit project or user context. Verify against sandbox unless the user explicitly authorizes a named live effect.

## 5. Verify

Search for every retired identifier and old version pin identified by the changelog and the original repository audit. Run formatting, compilation or typecheck, build, and relevant tests. Exercise only the Offer, subscription, webhook, and CLI journeys the project actually uses, and confirm older consumers remain pinned until independently migrated.

Do not delete v8 server compatibility code as part of an application migration.
