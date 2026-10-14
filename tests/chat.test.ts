import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { fakeClient, makeDb, type Db } from "./fakeSupabase";
import { todayKey } from "../lib/day";

let db: Db;
let user: { id: string; email: string } | null;
const create = vi.fn();

vi.mock("../lib/supabase/server", () => ({ createClient: () => fakeClient(db, user) }));
vi.mock("../lib/supabase/admin", () => ({ createAdminClient: () => fakeClient(db, user) }));
vi.mock("@anthropic-ai/sdk", () => ({
  default: class {
    messages = { create };
  },
}));

import { POST } from "../app/api/chat/route";

const U = { id: "user-1", email: "a@b.com" };
const day = todayKey();

function post(message: string) {
  return POST(
    new NextRequest("http://localhost/api/chat", { method: "POST", body: JSON.stringify({ message }) })
  );
}
function reply(text: string) {
  create.mockResolvedValueOnce({ content: [{ type: "text", text }] });
}

beforeEach(() => {
  process.env.ANTHROPIC_API_KEY = "k";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "k";
  create.mockReset();
  db = makeDb();
  user = U;
});

describe("POST /api/chat", () => {
  it("rejects signed-out visitors", async () => {
    user = null;
    expect((await post("hi")).status).toBe(401);
    expect(create).not.toHaveBeenCalled();
  });

  it("asks for payment and never calls the model when unpaid", async () => {
    expect((await post("hi")).status).toBe(402);
    expect(create).not.toHaveBeenCalled();
  });

  it("lets a person who paid for today talk and saves the exchange", async () => {
    db.issues.push({ id: "1", user_id: U.id, day, paid: true, closed: false, turns: 0, messages: [] });
    reply("Tell me more, baby.");
    const res = await post("My sister won't talk to me.");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ reply: "Tell me more, baby.", done: false });
    expect(db.issues[0].messages).toHaveLength(2);
    expect(db.issues[0].turns).toBe(1);
  });

  it("lets an active subscriber talk without a paid day, creating the day's row", async () => {
    db.subscriptions.push({
      user_id: U.id,
      status: "active",
      current_period_end: new Date(Date.now() + 86400000).toISOString(),
    });
    reply("Go on.");
    expect((await post("Need advice")).status).toBe(200);
    expect(db.issues).toHaveLength(1);
    expect(db.issues[0].messages).toHaveLength(2);
  });

  it("locks out a canceled subscriber", async () => {
    db.subscriptions.push({
      user_id: U.id,
      status: "canceled",
      current_period_end: new Date(Date.now() - 30 * 86400000).toISOString(),
    });
    expect((await post("hello")).status).toBe(402);
  });

  it("closes the visit when she sends the closing marker, and strips it", async () => {
    db.issues.push({ id: "1", user_id: U.id, day, paid: true, closed: false, turns: 0, messages: [] });
    reply("Now go on and do it.\n[[AMEN]]");
    const body = await (await post("ok")).json();
    expect(body.done).toBe(true);
    expect(body.reply).toBe("Now go on and do it.");
    expect(db.issues[0].closed).toBe(true);
  });

  it("refuses more messages once the visit is closed", async () => {
    db.issues.push({ id: "1", user_id: U.id, day, paid: true, closed: true, turns: 3, messages: [] });
    expect((await post("one more")).status).toBe(403);
    expect(create).not.toHaveBeenCalled();
  });

  it("never closes a visit when the person may be in crisis", async () => {
    db.issues.push({ id: "1", user_id: U.id, day, paid: true, closed: false, turns: 0, messages: [] });
    reply("I'm right here. Call or text 988.\n[[AMEN]]");
    const body = await (await post("I want to die")).json();
    expect(body.done).toBe(false);
    expect(body.reply).not.toContain("[[AMEN]]");
    const system = create.mock.calls[0][0].system;
    expect(system.map((b: any) => b.text).join(" ")).toContain("988");
  });

  it("returns 409 and saves nothing when another message landed first", async () => {
    db.issues.push({ id: "1", user_id: U.id, day, paid: true, closed: false, turns: 0, messages: [] });
    create.mockImplementationOnce(async () => {
      db.issues[0].turns = 1; // a second request saved while this one was thinking
      return { content: [{ type: "text", text: "Mm-hmm." }] };
    });
    expect((await post("hi")).status).toBe(409);
    expect(db.issues[0].messages).toHaveLength(0);
  });

  it("surfaces a model failure as 502 and saves nothing", async () => {
    db.issues.push({ id: "1", user_id: U.id, day, paid: true, closed: false, turns: 0, messages: [] });
    create.mockRejectedValueOnce(new Error("boom"));
    expect((await post("hi")).status).toBe(502);
    expect(db.issues[0].messages).toHaveLength(0);
  });

  it("forces a close on the eighth message of a normal visit", async () => {
    const msgs: any[] = [];
    for (let i = 0; i < 7; i++) {
      msgs.push({ role: "user", content: `q${i}` }, { role: "assistant", content: `a${i}` });
    }
    db.issues.push({ id: "1", user_id: U.id, day, paid: true, closed: false, turns: 7, messages: msgs });
    reply("Here is my advice.");
    const body = await (await post("last one")).json();
    expect(body.done).toBe(true);
  });
});
