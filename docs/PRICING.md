# Pricing

Gran Gran sells three things. Prices are set in `lib/pricing.ts` and can be changed with the
`PRICE_*_CENTS` environment variables, so you can test prices without touching code.

| Tier | Price | Who it is for | Why they upgrade |
| --- | --- | --- | --- |
| One Visit | $2.99 | Someone with one problem today | Wants to try her with no commitment |
| Porch Pass (core) | $9.99 / month | Someone who wants a daily check-in | Pays for about 3.3 visits and gets up to 30 |
| Rocking Chair | $79 / year (about $6.58 a month) | Regulars | Saves 34% against paying monthly |

The Porch Pass is the plan most people should land on. The single visit sets the anchor ($2.99),
and the monthly pass looks like an obvious deal next to it.

## Why the old $0.99 price was too low

Stripe charges 2.9% plus $0.30 on every card payment. On $0.99 that is about $0.33, a third of
the sale. After the AI cost, a $0.99 visit left roughly $0.55 to $0.62. At $2.99 the same visit
leaves about $2.50.

## Unit economics

Figures marked KNOWN come from public price pages when this was written (October 2026). Verify
them on Anthropic's and Stripe's own pricing pages before relying on them. Figures marked ASSUMED
are my estimates of how people will use the app and must be checked against your real usage.

KNOWN
- Claude Sonnet 5.5 API: $2 per million input tokens, $10 per million output tokens. Cache reads
  $0.20 per million. (Claude Haiku 5.5: $0.10 and $0.50.)
- Stripe: 2.9% + $0.30 per online card payment. Stripe Billing subscriptions add about 0.7% of
  billing volume on pay-as-you-go.

ASSUMED
- The system prompt is about 2,000 tokens. A typical visit is 5 messages of about 120 tokens each,
  with replies of about 220 tokens. A heavy visit is 8 long messages of about 500 tokens with
  replies of about 300 tokens.

| Per visit | AI cost without caching | AI cost with prompt caching |
| --- | --- | --- |
| Typical | about $0.04 | about $0.02 |
| Heavy | about $0.11 | about $0.08 |

The app already marks the system prompt for caching, so real costs should land at or below the
"without caching" column.

| Sale | Stripe fee | You keep before AI cost | After a typical / heavy visit |
| --- | --- | --- | --- |
| One Visit $2.99 | $0.39 | $2.60 | $2.56 / $2.49 |
| Porch Pass $9.99 | about $0.66 | about $9.33 | $8.93 / $8.23 after 10 visits, $8.14 / $6.03 after 30 |
| Rocking Chair $79 | about $3.14 | about $75.86 | $67.92 / $53.88 after 200 visits, $61.38 / $35.76 after 365 |

Even a customer who uses every plan to the maximum (one visit every day, all of them long) leaves
a profit. The one-visit-per-day limit is what protects you, so do not remove it.

## What it takes to make money

At these prices, one subscriber on the Porch Pass is worth about $8 to $9 a month and one single
visit is worth about $2.50. That means about 115 Porch Pass subscribers, or about 400 single
visits, to net $1,000 a month. How fast you get there depends on traffic and conversion, which
are unknown until you launch.

## Price test (run this before you lock the prices)

Never trust a price you have not tested. The cheapest test uses only Stripe and one environment
variable.

1. Weeks 1 and 2: launch at $2.99 / $9.99 / $79. Write down the bars below before you start.
2. In the Stripe dashboard, record checkout sessions started, sessions completed, and the mix of
   plans sold.
3. Weeks 3 and 4: change `PRICE_VISIT_CENTS` to 399 and nothing else, redeploy, and record the
   same numbers.

Suggested bars (my starting guess, not an industry benchmark, so adjust them to your comfort):
- At least 50% of started checkouts complete. Below that, the price or the page has a problem.
- At least 20% of paying customers choose a pass. Below that, make the pass look better next to the visit.
- Keep $3.99 only if revenue per started checkout goes up and completions do not fall by more than
  10 percentage points. Otherwise go back to $2.99.

If you change prices later for people who already subscribe, expect complaints. Existing subscribers
keep the price they signed up at in Stripe unless you change their subscription yourself.

## Other ways to earn once this works

- A free first message to lower the barrier. One exchange costs well under a cent at typical usage,
  so the risk is small and it should lift conversion. Test it before adding it.
- Gift visits (buy a visit for someone you love). Gift cards are a strong fit for this character.
- A "Sunday dinner" family plan with a few seats.
- A white-label version for churches, senior centers, or employee assistance programs.
