import { describe, expect, it } from "vitest";
import { computeEntitlement, isSubscriptionActive } from "../lib/entitlement";

const now = new Date("2026-10-14T12:00:00Z");
const day = 24 * 60 * 60 * 1000;
const iso = (ms: number) => new Date(ms).toISOString();

describe("entitlement", () => {
  it("lets an active subscriber in", () => {
    expect(
      isSubscriptionActive({ status: "active", current_period_end: iso(now.getTime() + 5 * day) }, now)
    ).toBe(true);
  });

  it("locks out canceled, unpaid, and missing subscriptions", () => {
    expect(isSubscriptionActive({ status: "canceled", current_period_end: iso(now.getTime() + day) }, now)).toBe(false);
    expect(isSubscriptionActive({ status: "unpaid", current_period_end: iso(now.getTime() + day) }, now)).toBe(false);
    expect(isSubscriptionActive(null, now)).toBe(false);
  });

  it("gives active subscribers a short grace window after the period end", () => {
    expect(isSubscriptionActive({ status: "active", current_period_end: iso(now.getTime() - day) }, now)).toBe(true);
    expect(isSubscriptionActive({ status: "active", current_period_end: iso(now.getTime() - 10 * day) }, now)).toBe(false);
  });

  it("does not lock out an active subscription with no end date", () => {
    expect(isSubscriptionActive({ status: "active", current_period_end: null }, now)).toBe(true);
  });

  it("gives past_due a grace window too, but not forever", () => {
    expect(isSubscriptionActive({ status: "past_due", current_period_end: iso(now.getTime() - day) }, now)).toBe(true);
    expect(isSubscriptionActive({ status: "past_due", current_period_end: iso(now.getTime() - 10 * day) }, now)).toBe(false);
  });

  it("combines a paid day and a subscription", () => {
    expect(computeEntitlement({ paid: true }, null, now).canChat).toBe(true);
    expect(computeEntitlement({ paid: false }, null, now).canChat).toBe(false);
    expect(computeEntitlement(null, { status: "active", current_period_end: iso(now.getTime() + day) }, now).canChat).toBe(true);
    expect(computeEntitlement(undefined, undefined, now).canChat).toBe(false);
  });
});
