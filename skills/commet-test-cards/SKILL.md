---
name: commet-test-cards
description: Show the test cards that work in a Commet sandbox checkout, for the scenario the person names or for the common ones, such as a successful payment, a decline, insufficient funds, an expired card, 3D Secure or a card from a country. Use when the person runs the test-cards command, asks for a Commet test card, or needs to pay a sandbox checkout or reproduce a failed payment.
---

# Commet test cards

This is a documentation lookup only. Use the input to choose a card scenario. Do not inspect billing data, create a checkout or change a sandbox or live organization, even with explicit approval. The only Commet MCP tool for this task is `search_docs`.

Show the sandbox cards that Commet's testing documentation lists. Never give a card number from memory, not even a well-known one: a card that is not in that documentation may behave differently in Commet.

## 1. Read the testing documentation

Use the first source you can read:

1. **The installed SDK.** Resolve `docs/manifest.json` from the installed package (the `commet` skill lists where each language installs it) and open the `testing-sandbox.md` document it lists under `platformDocumentation`.
2. **The public documentation**: `https://commet.co/docs/testing-sandbox.md`.
3. **The Commet MCP** tool `search_docs`, when the client has no web access.

If you can read none of them, say so and give the link `https://commet.co/docs/testing-sandbox#test-data`.

## 2. Show the cards

- **With a scenario** ("declined", "3D Secure", "Argentina"), show only the cards for it. If the documentation has none, say so and name the scenarios it does have.
- **Without one**, show the card for a successful payment, the failure scenarios and 3D Secure, and offer the cards by country instead of listing them all.

For each card give the number and what happens when it is used, then the expiry and CVC once, as the documentation gives them.

## 3. Say how to use them

- They work only in a `sandbox` checkout. Never use them in `live`, and never use a real card in a sandbox.
- For a card by country, choose the same country in the checkout's address.
- The Dev Tools panel on a sandbox checkout page fills in the address and the card.
- To see a renewal or a failed renewal without waiting, use the Test Clock described in the same document.

If the person is writing tests, offer to use these cards in them. If there is no checkout to pay yet, or it fails before the payment, the card is not the problem: suggest running the `commet-doctor` skill separately. It runs `commet doctor --output agent` in a Node project.
