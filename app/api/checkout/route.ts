import { NextRequest, NextResponse } from "next/server";
import { createClient } from "../../../lib/supabase/server";
import { getStripe } from "../../../lib/stripe";
import { todayKey } from "../../../lib/day";
import { getPlans, isPlanId, type PlanId } from "../../../lib/pricing";
import { computeEntitlement } from "../../../lib/entitlement";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  if (!process.env.STRIPE_SECRET_KEY) {
    return NextResponse.json({ error: "Payments are not configured" }, { status: 500 });
  }

  let body: any = {};
  try {
    body = await req.json();
  } catch {
    // An empty body means the single visit, for older clients.
  }
  const planId: PlanId = isPlanId(body?.plan) ? body.plan : "visit";
  const plan = getPlans()[planId];

  const day = todayKey();
  const [{ data: issue }, { data: sub }] = await Promise.all([
    supabase.from("issues").select("paid").eq("user_id", user.id).eq("day", day).maybeSingle(),
    supabase
      .from("subscriptions")
      .select("status, current_period_end, cancel_at_period_end")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);
  const ent = computeEntitlement(issue, sub);
  if (ent.subscribed || (plan.mode === "payment" && ent.paidToday)) {
    return NextResponse.json({ error: "already_paid" }, { status: 409 });
  }

  const origin = process.env.NEXT_PUBLIC_SITE_URL || req.nextUrl.origin;
  const metadata = { user_id: user.id, day, plan: plan.id };

  const priceData =
    plan.mode === "subscription"
      ? {
          currency: "usd",
          unit_amount: plan.cents,
          recurring: { interval: plan.interval as "month" | "year" },
          product_data: { name: `Gran Gran ${plan.name}` },
        }
      : {
          currency: "usd",
          unit_amount: plan.cents,
          product_data: { name: "One visit with Gran Gran" },
        };

  try {
    const session = await getStripe().checkout.sessions.create(
      {
        mode: plan.mode,
        line_items: [{ quantity: 1, price_data: priceData }],
        customer_email: user.email ?? undefined,
        client_reference_id: user.id,
        metadata,
        ...(plan.mode === "subscription" ? { subscription_data: { metadata } } : {}),
        success_url: `${origin}/?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/`,
      },
      // Same person, same day, same plan and price: Stripe hands back the same
      // checkout page instead of opening a second one, so nobody pays twice by accident.
      { idempotencyKey: `checkout-${user.id}-${day}-${plan.id}-${plan.cents}` }
    );
    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("Checkout error", err);
    return NextResponse.json({ error: "Could not start checkout" }, { status: 502 });
  }
}

