# Subscriptions and plan changes

## Lifecycle and access

Current subscription statuses are `draft`, `pending_payment`, `trialing`, `active`, `past_due`, `paused`, and `canceled`.

Feature access is granted for `active`, `trialing`, and `past_due`. `pending_payment` does not grant access before the first payment succeeds, and `paused` does not grant access.

A customer has at most one open subscription (`draft` through `paused`) per organization, including under concurrent creates. Repeating creation while the open subscription is `pending_payment` reuses it, with the same subscription and checkout link, when the plan, the way its version was requested (plan code, experiment code, or `planVersionId`), the price, the interval, and the requested promotion match; omitting a previously requested promo code or direct Offer replaces it and invalidates the old checkout. An unpaid checkout follows the latest version of what was requested, so a plan edit does not stop a repeated request from reusing it; see [plan-versions-and-moves.md](plan-versions-and-moves.md).

Free subscriptions activate without a paid checkout. Paid flows, and trials that require a payment method, route through the organization's configured payment provider.

When a trial reaches its first paid invoice, a retryable provider decline enters `past_due` recovery. Missing-payment-method and customer-action-required outcomes remain `pending_payment`.

## Trials

Trials belong to the plan price: trial days, and whether the trial requires a payment method. A subscription can override the days or skip the trial. Offers never carry trials.

A change from a free plan to a paid plan can also carry trial days, replacing the price's trial even when the customer had that plan before; zero days starts no trial. When the price's trial requires no payment method, the trial starts at once. Otherwise the customer saves a payment method with nothing charged, stays on the free plan until then, and the trial starts when it is saved. An Offer or promo code on that change starts at the first charge after the trial, and is refused when the trial requires no payment method. Trial days on any other change are refused.

A trial that requires no payment method starts `trialing` at creation with no checkout: the checkout URL is `null` and the subscription has no payment method. Such a subscription cannot be combined with an Offer, a promo code, a Card Promotion, a provider, or payment-method types. If the trial ends without a saved payment method, nothing is charged: the subscription moves to the plan group's default plan when there is one, and otherwise is canceled with the `trial_ended_without_payment_method` reason; the trial-expired event is sent. A `null` checkout URL therefore means `active` (free plan) or `trialing`, never a failed checkout.

A running trial can be extended to a later end, at most 730 days ahead, through the API or the dashboard. The extension charges nothing: the first charge, or the move to the default plan without a saved payment method, happens at the new end. Allowances keep refilling every month of the trial until it ends, and an applied Offer still starts when the trial ends. It is refused while a cancellation, pause, or plan change is pending or a plan-change payment is processing. It sends the trial-extended event, and the trial-will-end notice can fire again when the end moves to another UTC day.

## Introductory Offers

An automatic Introductory Offer is an independent Offer placed on one base plan price. Subscription creation applies it when the customer is eligible and no explicit override is supplied.

Current eligibility excludes customers with an `active`, `past_due`, or `paused` subscription in the organization. A direct `offerId` is an explicit override. An immediate plan or interval change carries an applied Offer's discount to the destination and re-dates it to the new period, unless the Offer's plan or interval limit leaves the destination out, in which case the Offer ends. The change charge counts as the next discounted cycle. An immediate change can replace the discount with a new `offerId` or `promoCode`; a scheduled change accepts neither. Credit for the old plan uses the effective price actually paid.

## Plan and interval changes

Portal and dashboard changes require both plans to belong to the same plan group, and so does an API change that does not choose when it applies. For those, classification is not based on comparing prices:

- an interval upgrade is immediate;
- an interval downgrade is scheduled;
- a lower `sortOrder` in the group is a scheduled plan downgrade;
- paid-to-free is scheduled;
- other valid changes are immediate;
- free-to-free is immediate and creates no charge.

An API change between paid plans can choose when it applies, now or at the end of the period. It then accepts any paid plan of the organization, inside or outside the subscription's group, and the group order and interval direction stop deciding. Both timings are refused at once when the new plan does not fit the customer's seats. A change from a free plan is never scheduled, and a change to a free plan never applies now. Without a choice, a scheduled change that does not fit the seats is accepted with a warning and dropped at renewal if it still does not fit.

The preview of a change that chooses now includes the current plan's extra usage and the new plan's extra seats; without a choice the estimate leaves both out. A scheduled change charges at renewal the new plan's full price plus the extra usage of the period that ends, at the terms of the plan it leaves.

Immediate paid changes restart the billing period. Commet credits the unused portion of the old effective plan price, charges the full new plan price, applies available customer credits, keeps or ends the prior Offer as described above, resets the new plan allocation, and records a new feature snapshot. Unused proration credit beyond the new charge, and unused prepaid periods, become customer credit.

Scheduled changes take effect at trial end or current-period end. A scheduled change can be revoked before it applies (`revokeScheduledPlanChange`; in the portal, Keep current plan, which is hidden when the change goes to a plan outside the group).

A change to another plan lands on that plan's current version and drops a pending version move without a version event. The destination must sell the subscription's currency in its country; otherwise the change is refused and the portal does not offer that plan. An interval change on the same plan keeps the subscription's version when that version sells the interval in its currency and country, and otherwise lands on the plan's current version.

A move to another version of the same plan is not a plan change: it does not prorate or restart the period. See [plan-versions-and-moves.md](plan-versions-and-moves.md).

## Cancellation and reactivation

When the plan's group has a default plan, canceling a paid subscription moves it to that plan instead of ending it: at once with `immediate`, otherwise at the end of the period or trial as a scheduled plan change that uncancel reverts. The move sends plan-change events with the reason as the cancel reason, never the cancellation event, and it applies to the API, the dashboard, and the customer portal alike. Canceling the default plan itself ends the subscription. The rest of this section describes a subscription that actually ends.

Cancellation can be immediate or scheduled. Free, `pending_payment`, `past_due`, and `paused` subscriptions cancel immediately; one-time subscriptions are not cancelable. A scheduled trial cancellation ends at trial end without converting to paid or charging. An immediate cancellation also ends a subscription already scheduled to cancel, and keeps the stored reason unless a new one is sent. A scheduled paid cancellation ends at the current paid period boundary, extended only through contiguous accepted free phases (a zero fixed price); later paid Offer phases do not extend it. Canceling a past-due subscription stops dunning and voids unpaid invoices. A subscription that ends with a version move pending ends on its version and drops the move.

A full or partial refund does not change the subscription. Cancel it separately when access should end.

Cancellation does not reset or delete the persisted subscription balance.

Reactivation charges first and restores state only after payment succeeds. It does not automatically reset an already initialized balance. A canceled subscription returns on the latest version of what was bought, and a past-due one stays on its version; see [plan-versions-and-moves.md](plan-versions-and-moves.md).

## Pause and resume

Only paid recurring subscriptions in `active` or `trialing` can be paused, and not while a cancellation, plan change, or plan-change checkout is pending, while a plan-change charge is still in progress, while prepaid periods extend beyond the current period, or while another pause is already scheduled.

- `immediate` stops access now and preserves the unused paid or trial time. Resuming restores that remaining time without a charge, and renewal moves by the paused duration.
- `period_end` keeps access until the current period or trial ends and skips the next renewal. Resuming charges a new period with the saved payment method; access returns after settlement.

A positive duration schedules an automatic resume attempt measured from the effective pause time; no duration means the pause lasts until a manual resume. Paused subscriptions do not generate renewal invoices, but a period-end pause can still invoice usage, overage, or seat adjustments from the period that ended.

A declined resume charge keeps the subscription `paused` and its invoice outstanding while the normal retry schedule runs; exhausting it ends the subscription like any exhausted dunning (moved to the plan group's default plan, or canceled). Canceling a paused subscription discards its preserved time; a scheduled pause must be revoked before cancellation. Use resume for `paused` and reactivation for `canceled`.

## Prepaid periods

A recurring subscription can pay billing periods in advance through a hosted checkout, with any payment method; the billing interval does not change. The plan base of each covered period is invoiced as a zero `(prepaid)` line. While prepaid periods extend beyond the current period, the subscription cannot be paused and cannot move to USD. An immediate plan change credits the unused prepaid periods as customer credit.

## Plan grants

A plan grant temporarily extends an active subscription's feature access to a higher plan in the same plan group, for a number of cycles, until a date, or until revoked. It changes no price, period, invoice, or seat count, and it is independent of the subscription's own plan and version.
