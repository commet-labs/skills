---
name: migrate-commet-v7-to-v8
description: Migrate a Commet integration from SDK v7 and API 2026-07-11 to SDK v8 and API 2026-07-24 across Node, Python, Go, Java, or PHP. Use the versioned changelog and target SDK's installed documentation as the contract while removing v7 usage without compatibility shims.
---

# Migrate Commet v7 to v8

Use the versioned changelog as the boundary definition:
https://commet.co/changelog/offers-and-pricing

This skill sequences the migration. It does not duplicate the changelog's method, field, route, error, or webhook inventory.

## 1. Confirm the boundary

Inspect dependency manifests, lockfiles, imports, client initialization, exported Commet types, raw REST requests, webhook handlers, CLI use, and explicit API or webhook pins across Node, Python, Go, Java, and PHP project files.

Confirm that the active integration is on the v7 to v8 boundary. If it is older, apply earlier migration guidance first. If it is already newer, do not force this migration onto it.

## 2. Install and read the target contract

Upgrade only the active language SDK to its v8 major using that ecosystem's package manager. Upgrade Node integration packages (`@commet/next`, `@commet/ai-sdk`, `@commet/better-auth`) only to releases whose installed peer ranges support the selected `@commet/node` v8 version; their current releases require `@commet/node` v9, so installing them at latest conflicts with v8. Resolve `docs/manifest.json` from the installed target artifact, read its entrypoint, and use its generated reference and types for every replacement.

When Node is present, run `commet doctor --output agent` after installing and resolve failed package, documentation, compatibility, API-version, or project-context checks.

Read the versioned changelog and the target SDK's installed documentation together; the changelog is not a complete inventory. The 2026-07-24 boundary also changes these shapes, which matter for raw REST calls and webhook handlers:

- seat balances come wrapped under `balances`;
- error responses no longer carry a `success` flag;
- payout verification reports `outcome` instead of `alreadyExists`;
- the feature state in `customer.state_changed` is a discriminated union;
- raw calls to the old portal, seat removal, and quota removal routes stop working after this boundary: the current routes are `POST /portal/sessions`, `POST /seats/remove`, and `POST /usage/quota/remove`;
- reactivation returns the subscription ID, the invoice ID, and a payment `status` instead of a retry flag.

Offers never accept trials on this contract either: the API rejects a `free_trial` phase, although the changelog's Offer table says an introductory Offer has an optional free trial. Put a trial on the plan price instead. Do not recreate removed v7 methods, response wrappers, routes, or aliases by hand; the versioned server contract owns compatibility for clients that remain pinned.

## 3. Migrate one concern at a time

1. Update imports and client initialization.
2. Replace each request and response using the target installed types and changelog.
3. Update raw API and webhook pins only for consumers included in this migration.
4. Preserve customer identity, selection behavior, logical event identity, idempotency, and authorization semantics.
5. Compile or typecheck after each coherent concern so target-SDK errors drive the remaining work.

Do not adopt unrelated product capabilities merely because the target SDK exposes them.

## 4. Guard remote verification

Repository migration is local. Before exercising a remote request, state the exact organization and `sandbox` or `live` mode. Use a passing `PROJECT_CONTEXT_VALID` doctor check in Node projects; otherwise require explicit project or user context. Verify against sandbox unless the user explicitly authorizes a named live effect.

## 5. Verify

Search for every retired identifier and old version pin identified by the changelog and the original repository audit. Run formatting, compilation or typecheck, build, and relevant tests. Exercise only the Commet journeys the project actually uses, and confirm independent webhook pins remain intentional.

Keep unrelated refactors out of the migration.
