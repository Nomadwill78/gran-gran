// Decides whether someone may talk to Gran Gran today.

export type SubscriptionRow = {
  status: string;
  current_period_end: string | null;
  cancel_at_period_end?: boolean | null;
};

// Stripe statuses that mean the person has paid and is in good standing.
// "past_due" gets a short grace window handled below, everything else is locked out.
const ACTIVE = new Set(["active", "trialing"]);
const GRACE_MS = 3 * 24 * 60 * 60 * 1000;

export function isSubscriptionActive(
  sub: SubscriptionRow | null | undefined,
  now: Date = new Date()
): boolean {
  if (!sub) return false;
  const end = sub.current_period_end ? new Date(sub.current_period_end).getTime() : 0;
  if (ACTIVE.has(sub.status)) {
    // A missing end date should never lock out someone Stripe says is active.
    return end === 0 || end + GRACE_MS > now.getTime();
  }
  if (sub.status === "past_due") {
    return end > 0 && end + GRACE_MS > now.getTime();
  }
  return false;
}

export type Entitlement = {
  paidToday: boolean; // bought a single visit for today
  subscribed: boolean; // active Porch Pass or Rocking Chair
  canChat: boolean;
};

export function computeEntitlement(
  issue: { paid?: boolean | null } | null | undefined,
  sub: SubscriptionRow | null | undefined,
  now: Date = new Date()
): Entitlement {
  const paidToday = !!issue?.paid;
  const subscribed = isSubscriptionActive(sub, now);
  return { paidToday, subscribed, canChat: paidToday || subscribed };
}
