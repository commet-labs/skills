---
name: migrate-credit-packs
description: Migrate a Commet credits plan and its integration from credit packs to buying credits by quantity. Turns each plan's packs into a price per credit, a minimum and volume prices, publishes them as a new plan version, moves the current subscribers to it, and replaces pack code with quantity purchases. Use when a project or organization sells credit packs, calls the credit pack API, or buys credits with creditPackId.
---

# Migrate credit packs to credits by quantity

Credit packs are retired. Customers buy any whole quantity of credits at the price per credit of their plan version, with an optional minimum, and volume prices give larger purchases a lower price per credit. After the retirement, in every API version:

- the credit pack list returns an empty list, and plan reads return no packs;
- creating, updating or deleting a pack answers `410 endpoint_deprecated`;
- a purchase with `creditPackId` answers `404 credit_pack_not_found` and charges nothing;
- credits already bought with a pack stay and are spent as before.

A plan version without a price per credit sells no credits. A subscriber buys at the price of its own version, so the price per credit only reaches existing subscribers once they move to the version that has it.

Reference: https://commet.co/docs/credit-packs (it redirects to Buy Credits once packs are retired)

## 1. Confirm the scope

State the exact organization and `sandbox` or `live` mode before reading or changing anything remote. In Node projects, run `commet doctor --output agent` and require a passing `PROJECT_CONTEXT_VALID` check; otherwise take the organization and mode from the user.

Install or locate the project's Commet SDK and resolve `docs/manifest.json` from the installed artifact. Use its reference for every method and field named below. Without an SDK, use the REST reference or the Commet MCP tools for plan drafts and credit purchases.

## 2. Read the packs while they exist

List the credit packs and, for each credits plan, the packs each version sells. A pack's `price` is the USD price in cents. If the list is already empty because packs were retired, ask the user for each plan's packs: credits and price.

## 3. Turn each plan's packs into prices

Sort the plan's packs by credits and compute each pack's price per credit in rate scale (10000 = $1.00): `price in cents × 100 / credits`.

- **Price per credit**: the highest per-credit price, usually the smallest pack's.
- **Minimum**: the smallest pack's credits, when the user wants it as the smallest purchase.
- **Volume prices**: each larger pack whose per-credit price is lower than every smaller pack's becomes `{ fromQuantity: pack credits, unitPrice: its rate }`. Each one starts above the minimum and the one before it, costs less than the price per credit and the one before it, and a plan holds up to 10.

Rate scale has no fractions, so a pack total may not be reachable exactly. Show the user a table with each pack's old total and its new total (`credits × unitPrice / 10000`), rounding down or up as they choose. Also tell them:

- a volume price applies to every quantity from its start, not only to the old pack size;
- quantities between the old pack sizes become possible;
- other currencies convert the price per credit and volume prices with the plan's exchange rate, so a pack price set by hand for a country is not carried over.

Get the user's approval for the prices before any remote change.

## 4. Publish the prices and move the subscribers

For each plan, with approval for the stated organization and mode:

1. Start a draft from the plan's current version.
2. Set the draft's credit rules: `creditPurchaseUnitPrice`, `creditPurchaseMinimum` and `creditPurchaseTiers`.
3. Preview publishing it as the current version with a move of the earlier versions' subscribers. The preview lists every subscriber and what changes for them. Moving also brings subscribers on older versions to the current version's features and included credits, so show the user what changes.
4. Publish with the move the user chooses: `now` gives the subscribers the price per credit today, `period_end` at their next renewal. If some subscribers do not fit, nothing is published: show the reasons and apply the changes the user approves.

Do this in `sandbox` first when the organization has the same plans there. A `live` publication needs the user's explicit approval for that organization.

## 5. Replace pack code in the project

Search the project for every credit pack call, type and identifier: the pack list, pack create, update and delete calls, `creditPackId`, MCP pack tools, and UI that renders packs.

- **Selling credits**: replace a pack picker with a quantity choice. Either send the customer to the Customer Portal, which shows the total with the minimum and volume prices and opens a checkout for a customer without a saved payment method, or call the credit purchase with `quantity` and a `successUrl`, then redirect to the returned checkout URL when the status asks for it.
- **Showing prices**: plan reads do not return the price per credit. If the app shows a price before purchase, keep the approved prices in the app's configuration or show the Portal's total.
- **Managing packs**: remove the code that creates, updates or deletes packs.
- **Webhooks**: `credits.purchased` keeps `creditPackName`, which reads "Credit purchase" for a quantity. Handlers that branch on a pack name or ID should read `credits` instead.

Do not keep pack code behind a fallback: after the retirement it only receives empty lists and errors.

## 6. Verify

- Read each plan's current version back and confirm its price per credit, minimum and volume prices.
- Confirm that the subscribers moved, or have a scheduled move, to that version.
- Search the project again for pack identifiers, then run formatting, typecheck, build and the relevant tests.
- Exercise a purchase only in `sandbox`. A `live` purchase charges a real payment method and needs the user's explicit approval.
