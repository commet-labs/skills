# Usage, balances, and seats

## Consumption models

A plan uses one consumption model for usage features:

- `metered` aggregates usage and invoices allowed overage;
- `credits` consumes plan credits and then purchased credits;
- `balance` deducts rate-scale value and either blocks or permits negative overage according to `blockOnExhaustion`.

Credits plans also accept `blockOnExhaustion: false` once they have a price per credit: the shortfall is then billed as credit overage instead of stopping usage. Credits are not an unconditional hard stop.

Feature types are `boolean`, `usage`, `seats`, and `quota`. `metered` is a consumption model, not a persisted feature type.

Use `featureAccess.get()` for current feature state. Use `usage.check()` before a prospective consumption, then `usage.track()` to record it. `usage.set()` replaces a metered feature's current-period usage with an exact value; protect retries with an idempotency key. Usage inputs use `featureCode`; the logical body identity is `eventId`.

When Commet cannot reach its database, usage checks, feature access, the active subscription, and a subscription by ID repeat the last answer given to the same request (same customer, feature, and quantity) for up to 15 days, even a denial. A request never answered before, and every other request, gets `503 service_unavailable`. When an access check still fails after the SDK's retries (a 5xx, a timeout, or a network error), current SDKs return a fallback answer that allows access and carries no plan or usage fields instead of throwing; a 4xx still throws. Read the installed SDK types for the fallback's shape.

## Resets and purchases

Credits and balance each have a plan part, spent first, and a purchased part (credit purchases, top-ups, auto top-ups, and manual adjustments). The purchased part is kept until the subscription ends, unless the plan sets a purchase expiry.

- A reset replaces only the plan part: `planCredits` for credits, `currentBalance` for balance. `purchasedCredits` and `purchasedBalance` survive every reset.
- A plan's `purchaseExpiry` (1 to 120 months; `null`, the default, means never) makes each credit purchase, top-up, automatic top-up and positive manual adjustment expire that long after it was added; a purchase on a day the expiry month lacks expires on that month's last day. Usage spends the plan part first, then dated purchases soonest-expiring first, then undated ones. Whatever is left on the date is removed and `credits.purchase_expired` or `balance.purchase_expired` fires. The part of a top-up that pays overage debt never expires. Each purchase keeps the term of the plan version it was made under: changing the term or moving the subscription keeps existing dates. The subscription's `credits.nextExpiration` / `balance.nextExpiration` gives the next amount to expire and its date.
- The plan decides what happens to unused plan credits or plan balance at reset (`unusedPlanCredits` / `unusedPlanBalance`): they expire (the default) or roll over, capped by `maxPlanCredits` / `maxPlanBalance`. Never state that a plan part never rolls over without reading the plan.
- An unlimited plan part (`unlimitedPlanCredits` / `unlimitedPlanBalance`) is never spent by usage; only a spend limit caps it.
- `planCreditLimit` / `planBalanceLimit` cap how much of the plan part a subscription spends per day or per week.
- Credit purchases and balance top-ups add to the purchased part, after first paying back any debt on the plan part.
- Auto top-up can buy credits or balance automatically when the remaining amount runs low; it is configured per subscription.
- Volume prices lower the price of larger purchases. A credit purchase or balance top-up that reaches a volume price pays that price on the whole purchase, the highest one it reaches when there are several; a discounted top-up still adds its full amount to the purchased balance. They apply to every way of buying (API, Customer Portal, checkout, and auto top-up), are terms of the plan version like the price per credit, and never change credit overage, which stays at the plan's price per credit.
- Cancellation has no special balance mutation.
- Plan-change fulfillment resets the model-owned allocation to the new plan.
- A version move `now` first deducts usage already tracked, then adds or subtracts the difference in included plan credits or plan balance: an increase first pays any plan-part debt, a decrease never creates new debt, and purchased credits and balance are untouched. Scheduling a move at renewal changes nothing in the current period, including balance and `usage.check()`; the new version's allocation applies at that renewal's reset.

## Quota

Quota is a durable held-count feature, not per-period usage. `quota.add`, `set`, and `remove` mutate the held count; `quota.get` and `getAll` read allowances.

Held quota above the included amount is billed like seats: charged in advance, with increases during the period trued up from the period's high-water mark. Lowering the held count does not refund the current period.

## Seats

Seats use advance plus true-up. Incremental additions above the paid or included high-water mark are prorated from the increase time to period end.

Decreases are recorded but do not refund the current period. Re-increasing below the already paid high-water mark does not charge twice.
