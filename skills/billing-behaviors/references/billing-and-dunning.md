# Billing cycles and dunning

## Billing cycle

Recurring billing has two stages: a minute cron discovers passed deadlines and publishes queue messages, then the queue consumer executes the billing cycle. Discovery or enqueue success does not prove that the consumer ran, an invoice was created, or a provider charge was attempted.

Discovery uses the persisted `currentPeriodEnd` and `entitlementPeriodEnd` deadlines for active recurring subscriptions. It excludes `one_time` subscriptions and does not use legacy `billing_dom`, `billingDayOfMonth`, or `billingDayOfWeek` fields to decide whether a subscription is due. The public `billingDayOfMonth` value is derived from `billingAnchor`; it is not scheduling authority.

The cron frequency is polling cadence, not the subscription schedule. The exact due instant is the persisted deadline, advanced from `billingAnchor`; a deadline at `00:00 UTC` is valid data and can create a cohort without implying a global midnight scanner. Dashboard dates may omit the time, so inspect the exact stored timestamp before calling a renewal early or late.

Repeated discovery runs use a stable queue idempotency identity for the same organization, customer, subscription, and due timestamp. When diagnosing a missing renewal, verify the chain in order: persisted deadline, discovery eligibility, enqueue message and idempotency key, first queue delivery, consumer outcome, invoice/transaction, and provider attempt.

Commet applies due subscription events, including a version move scheduled for renewal, resolves the billing period and the price from the subscription's plan version, calculates lines, persists the invoice, resets model-owned allocations when applicable, and records the period feature snapshot.

Quarterly, semiannual, and yearly subscriptions still process monthly boundaries. The plan base is charged only on a billing month; applicable overage can be invoiced at intermediate monthly boundaries.

Free plans have no plan-base invoice, but their monthly period and configured allocations still rotate.

Paused subscriptions generate no renewal invoices. A period-end pause can still produce a final invoice for usage, overage, or seat adjustments from the period that ended; it does not charge advance capacity for the next period.

## Invoice composition

Recurring invoices contain, in order:

1. the plan base when applicable;
2. active add-on base lines on billing months;
3. feature, usage, or seat lines;
4. one negative discount line when an Offer Application is active, whatever placed it: introductory, direct `offerId`, promo code, or Card Promotion;
5. customer credit lines: the customer's available credit grants in the invoice currency, applied oldest first.

An active Offer discount applies to the plan base only. It does not discount add-ons, seats, or feature overage.

A period paid in advance through prepaid periods shows the plan base as a zero `(prepaid)` line. An immediate plan change invoice carries a proration `credit` line for the unused old plan; credit larger than the new charge becomes a customer credit grant used by later invoices.

## Dunning

The original renewal decline is day 0. Automatic retries follow the organization's dunning window: 7 days by default, or 14, 21, or 30. The window is capped by billing interval (weekly 7, monthly 21, longer intervals 30) and fixed on the subscription when dunning starts, so a later settings change does not affect a subscription already in dunning. The default 7-day window retries at days 1, 3, 5, and 7; longer windows add retries. Do not hard-code a retry count or last retry day; read the subscription's own schedule.

When the last retry fails, dunning is exhausted: the invoice becomes uncollectible and the retry-failed event is sent. Then:

- when the plan's group has a default plan, the subscription moves to that plan at once, with plan-change events carrying the cancel reason and no cancellation event;
- otherwise it is canceled with the `dunning_exhausted` reason and the cancellation event is sent.

Integrations that only listen for cancellation miss the first case.

A successful recovery settles the existing invoice and subscription relationship. It is not a new subscription sale.

A version move scheduled for renewal waits while the subscription is `past_due`. After the outstanding renewal is paid, the subscription keeps renewing and moves at the next renewal, the end of the period that the collected renewal paid for. Exhausting dunning drops the move without a version event: the subscription is canceled on its version, or moves to the plan group's default plan, which lands on that plan's current version.

Use typed webhook events for background communication, and query subscription state directly for access decisions.
