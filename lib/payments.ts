import type Stripe from "stripe";
import { createAdminClient } from "./supabase/admin";
import { getStripe } from "./stripe";
import { isPlanId } from "./pricing";

async function recordPayment(
  session: Stripe.Checkout.Session,
  userId: string,
  day: string | null,
  duplicate: boolean
) {
  const admin = createAdminClient();
  const { error } = await admin.from("payments").upsert(
    {
      stripe_session_id: session.id,
      user_id: userId,
      plan: session.metadata?.plan ?? null,
      amount_cents: session.amount_total ?? null,
      currency: session.currency ?? null,
      day,
      duplicate,
    },
    { onConflict: "stripe_session_id", ignoreDuplicates: true }
  );
  // The ledger is for bookkeeping. A failure here must not block the customer.
  if (error) console.error("recordPayment error", error);
}

// Marks the day's issue as paid for a one-time visit. Safe to call more than once.
export async function markVisitPaid(session: Stripe.Checkout.Session): Promise<boolean> {
  const userId = session.metadata?.user_id;
  const day = session.metadata?.day;
  if (!userId || !day || session.payment_status !== "paid") return false;

  const admin = createAdminClient();
  const { data: existing, error: readError } = await admin
    .from("issues")
    .select("paid, stripe_session_id")
    .eq("user_id", userId)
    .eq("day", day)
    .maybeSingle();
  if (readError) {
    console.error("markVisitPaid read error", readError);
    return false;
  }

  // Paid twice for the same day (two tabs, say). Keep the first, log the second
  // as a duplicate so it can be refunded from the Stripe dashboard.
  if (existing?.paid && existing.stripe_session_id && existing.stripe_session_id !== session.id) {
    console.warn("Duplicate payment for the same day", session.id, "user", userId);
    await recordPayment(session, userId, day, true);
    return true;
  }

  const { error } = await admin
    .from("issues")
    .upsert(
      { user_id: userId, day, paid: true, stripe_session_id: session.id },
      { onConflict: "user_id,day" }
    );
  if (error) {
    console.error("markVisitPaid error", error);
    return false;
  }
  await recordPayment(session, userId, day, false);
  return true;
}

// Copies a Stripe subscription into our table so the app knows who has access.
export async function syncSubscription(
  sub: Stripe.Subscription,
  fallbackUserId?: string | null
): Promise<boolean> {
  const admin = createAdminClient();
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer?.id ?? null;

  let userId = sub.metadata?.user_id || fallbackUserId || null;
  if (!userId) {
    const { data } = await admin
      .from("subscriptions")
      .select("user_id")
      .eq("stripe_subscription_id", sub.id)
      .maybeSingle();
    userId = data?.user_id ?? null;
  }
  if (!userId) {
    // Not one of ours (no user metadata). Acknowledge it so Stripe stops retrying.
    console.warn("syncSubscription: no user for subscription", sub.id);
    return true;
  }

  // In current Stripe API versions the billing period lives on the items.
  const periodEnd = sub.items?.data?.[0]?.current_period_end;
  const planMeta = sub.metadata?.plan;

  const { error } = await admin.from("subscriptions").upsert(
    {
      user_id: userId,
      stripe_customer_id: customerId,
      stripe_subscription_id: sub.id,
      plan: isPlanId(planMeta) ? planMeta : null,
      status: sub.status,
      current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
      cancel_at_period_end: !!sub.cancel_at_period_end,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );
  if (error) {
    console.error("syncSubscription error", error);
    return false;
  }
  return true;
}

// Handles a completed Checkout Session of either kind.
export async function handleCheckoutCompleted(session: Stripe.Checkout.Session): Promise<boolean> {
  if (session.mode === "subscription") {
    const userId = session.metadata?.user_id ?? null;
    const subId =
      typeof session.subscription === "string" ? session.subscription : session.subscription?.id;
    if (!subId) return false;
    if (session.payment_status !== "paid" && session.payment_status !== "no_payment_required") {
      return false;
    }
    const sub = await getStripe().subscriptions.retrieve(subId);
    const ok = await syncSubscription(sub, userId);
    if (ok && userId) await recordPayment(session, userId, null, false);
    return ok;
  }
  return markVisitPaid(session);
}
