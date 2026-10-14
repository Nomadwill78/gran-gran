# Handoff and sale notes

## What this is
A working, tested web app: sign in by email, pay per visit or by subscription, talk to a
fictional grandmother character, one visit per day. It runs on three paid services that each
buyer sets up in their own accounts: Vercel (hosting), Supabase (login and database), Stripe
(payments), plus an Anthropic API key for the AI.

## What a buyer gets
- Full source code (this repository).
- A written character guide (`docs/CHARACTER.md`) and pricing model (`docs/PRICING.md`).
- A passing test suite, a CI workflow, and a database schema they can run in one paste.

## What the seller must do before handing it over
1. Rotate every key: Anthropic, Supabase, Stripe. Never transfer keys. The buyer creates their own.
2. Remove the `.env.local` file from any copy you send. Check `git log` for accidentally committed secrets.
3. Delete or export real user data. The buyer should not inherit people's private conversations without a privacy-policy basis to do so.
4. Transfer the domain, if one is included.
5. Sign a short asset purchase agreement that states what is being sold (code, character, brand, domain), the price, and that you are the owner of the character and the code. The repo currently carries an MIT license (added when the GitHub repo was created). MIT lets anyone copy, use, and sell the code for free, so before you sell, make the GitHub repo private and replace or remove that license with terms a lawyer picks.
6. Disclose that the app was built with AI assistance (Claude), and that the character is an original creation.

## Honest list of what is not done yet
- **Not run against live services.** The code compiles, builds, and passes 35 automated tests that use in-memory fakes. It has not been run against a real Stripe account, a real Supabase project, or the live Anthropic API. Do a full test-mode pass (see the README checklist) before charging anyone.
- **No account deletion button.** The privacy page promises deletion on request. Today that is a manual step in the Supabase dashboard (deleting the user cascades their conversations). Cancel their Stripe subscription first.
- **No analytics.** Use the Stripe dashboard for conversion until you add a privacy-friendly tool such as Plausible or Vercel Analytics.
- **No rate limit on the sign-in form.** Supabase limits emails per hour, which is enough to start.
- **Legal pages are templates.** Have a lawyer review `/terms` and `/privacy` for your state and your company.
- **Next.js 14.** It is on the latest 14.x patch. Plan an upgrade to a newer major version.
- **A visit that crosses midnight Central.** If someone pays at 11:58 p.m. and starts talking after midnight, the payment counts for the day they paid, not the new day. Rare, and a manual refund or credit fixes it.
- **Duplicate payments.** Two payments for the same day are detected and logged in the `payments` table with `duplicate = true`. Refund those from the Stripe dashboard.

## Running costs to expect
Hosting and database can start on free tiers. The main cost is the AI. See `docs/PRICING.md` for the
per-visit math, and set a monthly spending limit in the Anthropic console.

## Where the value is
The character and her guardrails, the one-visit-per-day rule that caps your costs, and a payment flow that handles subscriptions, duplicates, and cancellations. The code is small on purpose.
