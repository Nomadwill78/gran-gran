import { afterEach, describe, expect, it } from "vitest";
import { annualPerMonthCents, formatPrice, getPlans, isPlanId } from "../lib/pricing";

afterEach(() => {
  delete process.env.PRICE_VISIT_CENTS;
  delete process.env.PRICE_MONTHLY_CENTS;
  delete process.env.PRICE_ANNUAL_CENTS;
});

describe("pricing", () => {
  it("has the default three tiers with a featured middle plan", () => {
    const p = getPlans();
    expect(p.visit.cents).toBe(299);
    expect(p.monthly.cents).toBe(999);
    expect(p.annual.cents).toBe(7900);
    expect(p.monthly.featured).toBe(true);
    expect(p.visit.mode).toBe("payment");
    expect(p.monthly.mode).toBe("subscription");
  });

  it("annual is cheaper per month than monthly, and monthly beats buying visits", () => {
    const p = getPlans();
    expect(annualPerMonthCents(p)).toBeLessThan(p.monthly.cents);
    expect(p.monthly.cents).toBeLessThan(p.visit.cents * 4);
  });

  it("accepts env overrides but ignores nonsense values", () => {
    process.env.PRICE_VISIT_CENTS = "399";
    process.env.PRICE_MONTHLY_CENTS = "abc";
    process.env.PRICE_ANNUAL_CENTS = "10";
    const p = getPlans();
    expect(p.visit.cents).toBe(399);
    expect(p.monthly.cents).toBe(999);
    expect(p.annual.cents).toBe(7900);
  });

  it("formats prices and validates plan ids", () => {
    expect(formatPrice(299)).toBe("$2.99");
    expect(formatPrice(7900)).toBe("$79");
    expect(isPlanId("monthly")).toBe(true);
    expect(isPlanId("free")).toBe(false);
  });
});
