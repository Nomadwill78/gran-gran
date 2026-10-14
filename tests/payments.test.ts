import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeClient, makeDb, type Db } from "./fakeSupabase";

let db: Db;
vi.mock("../lib/supabase/admin", () => ({ createAdminClient: () => fakeClient(db, null) }));
vi.mock("../lib/stripe", () => ({ getStripe: () => ({}) }));

import { markVisitPaid, syncSubscription } from "../lib/payments";

const session = (over: any = {}) =>
  ({
    id: "cs_1",
    mode: "payment",
    payment_status: "paid",
    amount_total: 299,
    currency: "usd",
    metadata: { user_id: "u1", day: "2026-10-14", plan: "visit" },
    ...over,
  }) as any;

beforeEach(() => {
  db = makeDb();
});

describe("markVisitPaid", () => {
  it("marks the day paid and writes a ledger row", async () => {
    expect(await markVisitPaid(session())).toBe(true);
    expect(db.issues[0]).toMatchObject({ user_id: "u1", day: "2026-10-14", paid: true, stripe_session_id: "cs_1" });
    expect(db.payments[0]).toMatchObject({ stripe_session_id: "cs_1", amount_cents: 299, duplicate: false });
  });

  it("is safe to call twice for the same session", async () => {
    await markVisitPaid(session());
    await markVisitPaid(session());
    expect(db.issues).toHaveLength(1);
    expect(db.payments).toHaveLength(1);
  });

  it("flags a second payment for the same day as a duplicate and keeps the first", async () => {
    await markVisitPaid(session());
    await markVisitPaid(session({ id: "cs_2" }));
    expect(db.issues[0].stripe_session_id).toBe("cs_1");
    expect(db.payments.find((p) => p.stripe_session_id === "cs_2")?.duplicate).toBe(true);
  });

  it("does nothing for an unpaid session", async () => {
    expect(await markVisitPaid(session({ payment_status: "unpaid" }))).toBe(false);
    expect(db.issues).toHaveLength(0);
  });
});

describe("syncSubscription", () => {
  const sub = (over: any = {}) =>
    ({
      id: "sub_1",
      customer: "cus_1",
      status: "active",
      cancel_at_period_end: false,
      metadata: { user_id: "u1", plan: "monthly" },
      items: { data: [{ current_period_end: 1800000000 }] },
      ...over,
    }) as any;

  it("stores status, plan, customer and period end", async () => {
    expect(await syncSubscription(sub())).toBe(true);
    expect(db.subscriptions[0]).toMatchObject({
      user_id: "u1",
      stripe_customer_id: "cus_1",
      stripe_subscription_id: "sub_1",
      plan: "monthly",
      status: "active",
      current_period_end: new Date(1800000000 * 1000).toISOString(),
    });
  });

  it("updates the same row when the subscription is canceled", async () => {
    await syncSubscription(sub());
    await syncSubscription(sub({ status: "canceled" }));
    expect(db.subscriptions).toHaveLength(1);
    expect(db.subscriptions[0].status).toBe("canceled");
  });

  it("acknowledges subscriptions that are not ours without writing anything", async () => {
    expect(await syncSubscription(sub({ metadata: {} }))).toBe(true);
    expect(db.subscriptions).toHaveLength(0);
  });
});
