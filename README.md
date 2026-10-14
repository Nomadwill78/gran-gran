# Gran Gran

A paid advice site. You sign in with your email, describe a problem, and Gran Gran, a fictional
80-year-old grandmother from the Mississippi Delta by way of Memphis, asks questions until she
understands, tells you the truth, and sends you off with a blessing. One visit per day.

- **Stack:** Next.js 14 (App Router, TypeScript), Supabase (login and data), Stripe (payments),
  Anthropic API (her voice).
- **Money:** One Visit $2.99, Porch Pass $9.99/month, Rocking Chair $79/year. See `docs/PRICING.md`.
- **Her:** See `docs/CHARACTER.md`.

## Set up Supabase (accounts, conversations, subscriptions)
1. Create a project at supabase.com.
2. SQL Editor: run all of `supabase/schema.sql`. It is safe on a new project and on top of an
   earlier version.
3. Authentication > URL Configuration: set Site URL to your live URL and add these Redirect URLs:
   `http://localhost:3000/**` and `https://YOUR-DOMAIN/**`
4. Project Settings > API: copy the project URL, anon key, and service role key.

## Set up Stripe (payments and subscriptions)
1. Create an account at stripe.com and stay in Test mode while you try things out.
2. Developers > API keys: copy the secret key into `STRIPE_SECRET_KEY`.
3. Developers > Webhooks > Add endpoint: URL `https://YOUR-DOMAIN/api/stripe/webhook`. Send these events:
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
   `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`.
   Copy the signing secret into `STRIPE_WEBHOOK_SECRET`.
4. Settings > Billing > Customer portal: turn it on and allow customers to cancel subscriptions.
   Without this, the Manage billing button will fail.
5. Test with card 4242 4242 4242 4242, any future date, any CVC. Test all three plans.
6. Locally, run `stripe listen --forward-to localhost:3000/api/stripe/webhook` and use the secret it prints.
7. When ready for real money, switch Stripe to Live mode and replace the key and webhook secret in
   your host with the live ones. Create the live webhook and turn on the live Customer portal too.

## Run locally
```
npm install
cp .env.example .env.local   # fill in all the values
npm run dev
```

## Check the code
```
npm run typecheck
npm test
npm run build
```

## Deploy
1. Push this folder to GitHub.
2. In Vercel, import the repo.
3. Add every variable from `.env.example` under Environment Variables, then deploy.
4. Keep the service role key and the Stripe secret key private. Never expose them to the browser.

## Before you take real money
- [ ] Run all three plans in Stripe test mode, including cancel from Manage billing.
- [ ] Have a lawyer review `/terms` and `/privacy`, and set `NEXT_PUBLIC_COMPANY_NAME` and `NEXT_PUBLIC_SUPPORT_EMAIL`.
- [ ] Talk to her with the prompts in `docs/CHARACTER.md` and read the replies out loud.
- [ ] Set a monthly spending limit in the Anthropic console.
- [ ] Turn on Stripe email receipts and Radar fraud protection.
- [ ] Send yourself the Supabase sign-in email and check it is not landing in spam.
- [ ] Decide how you will answer deletion requests (privacy page promises them).

## How it works
- `app/api/chat/route.ts`: the conversation. Checks payment, applies the safety net, calls the model, saves with an optimistic lock so a double-send cannot corrupt a visit.
- `app/api/checkout/route.ts`: opens Stripe Checkout for a visit (one-time) or a pass (subscription).
- `app/api/stripe/webhook/route.ts` and `lib/payments.ts`: record payments and subscription changes, flag duplicate payments for refund.
- `lib/entitlement.ts`: the one place that decides who gets in.
- `lib/character.ts`, `lib/safety.ts`, `lib/profile.ts`, `lib/pricing.ts`: her voice, the crisis net, the site text, the prices.
- `supabase/schema.sql`: tables for visits, subscriptions, and a payment ledger.

## Selling or handing this off
See `docs/HANDOFF.md`.
