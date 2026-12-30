# Catalog, pricing, Offers, and add-ons

## Plans and prices

Paid plans have one or more public plan-price resources. Free plans have no price row. Hiding a plan controls discovery; archiving it does not automatically cancel or migrate subscriptions.

Regional pricing sets the currency and prices each country pays. Configuring a local currency for a plan applies its prices and overage values to every supported country that uses that currency, derived from an exchange rate or fixed. A plan version can also price countries one by one, each with its own currency, USD included outside the United States, and each price set by hand or following the USD base at the country's rate.

Checkout uses the plan version's price for the request country. If the version has no price for that country, checkout uses the base USD price. The billing address is tax and payer data and never selects pricing. Server-to-server subscription creation has no request country, so the currency is decided when the buyer opens checkout.

Pass `priceId` to select a plan price. Omit it to use the default price.

A subscription persists the selected price identity and renews at the amount its plan version sells for it. Plan edits publish a new version and do not reach existing subscriptions until they are moved, while an unpaid checkout follows the latest version of what was requested; see [plan-versions-and-moves.md](plan-versions-and-moves.md). Archiving a price hides it from new selection while existing subscriptions continue using it.

## Offers

An Offer is an independent, reusable, discount-only sequence of phases:

- percentage discount;
- amount off with explicit currency amounts;
- fixed price with explicit currency amounts. A zero fixed price is a free cycle.

An Offer cannot contain a free trial: creating or updating an Offer with a `free_trial` phase is rejected. Trials belong to the plan price (trial days and whether the trial requires a payment method), and a subscription can override them; see [subscriptions-and-plan-changes.md](subscriptions-and-plan-changes.md). An accepted Offer Application can still show a `free_trial` phase, as a snapshot of the price's trial.

Non-final discount phases have a bounded number of cycles. The final phase may be indefinite, in which case the customer never returns to the normal price.

The Offer does not contain a purpose or price association. It can carry two optional limits: the plans (`planIds`) and the billing interval it applies to. A limited Offer is refused on a subscription outside its limit, whether it comes from `offerId`, a plan change, a promo code, or a Card Promotion, and an applied limited Offer ends when the customer changes to a plan or interval outside it. A limit added later reaches existing applications at their next plan or interval change. Attach a compatible Offer to one base price for automatic introductory selection, pass `offerId` for direct Promotional selection, reference it from a Promo Code, or distribute it to eligible card BINs through a Card Promotion on Enterprise organizations. Commet does not assign Offer or plan experiment variants; the caller chooses them, and sells a plan experiment with `planCode: "<plan>:<code>"`. An introductory placement accepts exactly one bounded `percentage` or `amount_off` phase; it cannot use `fixed_price` or an open-ended discount. An Offer can also be applied to, or removed from, an existing subscription directly.

Accepted offer terms are snapshotted in an Offer Application for billing and audit. The catalog Offer's phases, prices, and durations can change until a checkout or subscription first uses it, before any payment; a promo code on a new subscription counts when the customer opens the checkout, and a prepayment when it is paid. After that they stay locked, even if the Offer is paused or the checkout is abandoned: name, dates, limits, active state, and missing currencies can still change, and different terms need another Offer. Archiving the catalog Offer does not rewrite an existing application. The plan price itself comes from the subscription's plan version, not from the Offer Application.

Promo codes reference an Offer instead of owning separate discount economics. A compatible code Offer has at least one phase, and every phase except the last has a bounded number of cycles. A code that resolves to a zero first charge saves the payment method and activates without charging. Checkout resolves one active selection source.

## Add-ons

Add-ons are sold per plan version. Each has a plan scope, `planIds`, where an empty list means every plan, and each version sells its own set at its own prices, per country. Activation and renewal lines use the subscription's version; an add-on that only a newer version sells is refused until the subscription moves to that version. Credits are bought by quantity at the price per credit of the subscription's version.

An add-on is compatible when its consumption model is `boolean` or matches the plan's consumption model. Mid-period activation charges a prorated amount of the version's price and grants the feature after successful payment. Deactivation marks it inactive without refunding the current period and revokes a boolean add-on's access unless the plan or a plan grant also provides it.

Recurring billing includes active paid add-ons on billing-month invoices. Discounts do not apply to add-on lines.
