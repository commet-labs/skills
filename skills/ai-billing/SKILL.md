---
name: ai-billing
description: Implement and diagnose billing for AI usage with Commet, including the installed @commet/ai-sdk integration or direct usage reporting from Node, Python, Go, Java, and PHP. Use the installed SDK documentation for middleware options, token fields, pricing, errors, and balance behavior instead of copied formulas or API inventories.
---

# AI billing

Treat AI billing as a measured billing workflow. Exact middleware options, token fields, pricing inputs, errors, and SDK calls come from the installed documentation and generated types.

## Resolve installed context

1. Detect the installed Commet SDK, AI provider or gateway, model wrapper, and the code path that receives authoritative usage totals.
2. Locate the SDK's installed `docs/manifest.json`, read its entrypoint, and follow the indexed AI token billing, usage, balance, and error documentation.
3. For `@commet/ai-sdk`, also read its installed README and peer dependency versions.
4. In Node projects, run `commet doctor --output agent` and resolve failed package, documentation, compatibility, API-version, or project-context checks.

Do not use token field names, cost formulas, model identifiers, middleware options, or error codes from this skill. They change with the installed contract and provider integration.

## Implement

1. Confirm which customer and billable feature own the usage.
2. Confirm the product's configured consumption model and price source before writing tracking code. Do not silently convert between metered, credits, or balance behavior.
3. Model-token usage (a model with input and output tokens) bills only on a plan feature priced with AI model pricing, which needs a margin and is normally on a balance plan. On a feature with fixed per-unit pricing the API rejects the event (`pricing_mode_mismatch`), and a model outside Commet's catalog is not found. Check the feature's pricing mode before choosing between model tokens and a plain usage value.
4. Record usage only from the provider's final authoritative usage result. Preserve streaming behavior and the original model response.
5. Use a caller-owned logical event identity and the installed contract's idempotency mechanism so retries cannot double charge. With `@commet/ai-sdk`, each model call through a wrapped model is its own usage event (a tool loop makes one per step). From 6.1.1, wrap the model per request with an `idempotencyKey` that identifies that request: the first call uses it as is and later calls append `:<callIndex>`, or pass a function of `{ callIndex }` to build each key. A retried request then repeats the same keys and is billed once. Never share one static key across requests: the API keeps a key for 24 hours and rejects a reused key whose event differs (`409 idempotency_key_mismatch`), so that usage is not billed. Releases before 6.1.1 send the same key with every call of the wrapped model; upgrade, or omit the key (the SDK then generates one per call and reuses it across its own retries). For a durable business identity, report usage directly from the final usage result with the SDK's usage call and its `eventId`.
6. Define the expected application behavior when tracking fails. Do not silently claim billing succeeded when reporting failed. `@commet/ai-sdk` catches tracking errors and only logs a warning unless you pass `onTrackingError`, so a misconfigured feature bills nothing while the app keeps working. Always pass `onTrackingError` and surface or alert on the failure; throwing from it fails the model call.
7. Keep pricing and margin policy in Commet configuration when the installed product documentation assigns ownership there; do not duplicate it in application code.

## Guard effects

Code edits and local provider mocks are local. Creating or changing plans, features, prices, model mappings, balances, subscriptions, or usage events is a remote billing effect.

Before a remote effect, name the exact organization and `sandbox` or `live` mode. Use a passing `PROJECT_CONTEXT_VALID` doctor check in Node projects; otherwise require explicit project or user context. Verify billing changes in sandbox unless the user explicitly authorizes the named live effect.

Never print API keys, provider keys, prompts, completions, or full customer payloads while diagnosing token billing.

## Verify

Run the application's formatter, compiler or typecheck, and tests. Exercise successful usage reporting, retry with the same logical event identity, the chosen tracking-failure behavior, and the configured exhaustion behavior against sandbox when remote verification is authorized.
