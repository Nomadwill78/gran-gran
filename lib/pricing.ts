// Single source of truth for what Gran Gran sells.
// Amounts are in US cents. Override any of them with environment variables
// (no code change needed) to test different price points.

export type PlanId = "visit" | "monthly" | "annual";

export type Plan = {
  id: PlanId;
  name: string;
  tagline: string;
  cents: number;
  interval: "once" | "month" | "year";
  mode: "payment" | "subscription";
  perks: string[];
  featured?: boolean;
};

function cents(envName: string, fallback: number): number {
  const raw = process.env[envName];
  if (!raw) return fallback;
  const n = Number(raw);
  // Stripe's minimum charge is 50 cents. Ignore nonsense values.
  return Number.isInteger(n) && n >= 50 && n <= 100000 ? n : fallback;
}

export function getPlans(): Record<PlanId, Plan> {
  return {
    visit: {
      id: "visit",
      name: "One Visit",
      tagline: "Bring her one problem today.",
      cents: cents("PRICE_VISIT_CENTS", 299),
      interval: "once",
      mode: "payment",
      perks: ["One full conversation today", "She asks, she listens, she tells you straight"],
    },
    monthly: {
      id: "monthly",
      name: "Porch Pass",
      tagline: "A seat on the porch every day.",
      cents: cents("PRICE_MONTHLY_CENTS", 999),
      interval: "month",
      mode: "subscription",
      perks: ["One visit every day", "Cancel anytime in two clicks", "Cheaper than 4 single visits"],
      featured: true,
    },
    annual: {
      id: "annual",
      name: "Rocking Chair",
      tagline: "Your own chair, all year long.",
      cents: cents("PRICE_ANNUAL_CENTS", 7900),
      interval: "year",
      mode: "subscription",
      perks: ["One visit every day for a year", "Best value, about 2 months free", "Cancel anytime"],
    },
  };
}

export function isPlanId(value: unknown): value is PlanId {
  return value === "visit" || value === "monthly" || value === "annual";
}

export function formatPrice(totalCents: number): string {
  const dollars = totalCents / 100;
  return Number.isInteger(dollars) ? `$${dollars}` : `$${dollars.toFixed(2)}`;
}

export function intervalLabel(plan: Plan): string {
  if (plan.interval === "once") return "per visit";
  return plan.interval === "month" ? "per month" : "per year";
}

// What a month costs when you pay for the year, in cents.
export function annualPerMonthCents(plans: Record<PlanId, Plan>): number {
  return Math.round(plans.annual.cents / 12);
}
