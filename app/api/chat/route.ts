import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "../../../lib/supabase/server";
import { createAdminClient } from "../../../lib/supabase/admin";
import { todayKey } from "../../../lib/day";
import { END, buildSystem } from "../../../lib/character";
import { computeEntitlement } from "../../../lib/entitlement";
import { SAFETY_NOTE, detectSafetySignal } from "../../../lib/safety";

export const runtime = "nodejs";

const MAX_USER_TURNS = 8; // a normal visit ends by the eighth message
const MAX_MESSAGES = 40; // hard ceiling, only reachable when someone may be in crisis
const MAX_CHARS = 2000;

type Msg = { role: "user" | "assistant"; content: string };

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  const message = typeof body?.message === "string" ? body.message.trim().slice(0, MAX_CHARS) : "";
  if (!message) return NextResponse.json({ error: "Bad request" }, { status: 400 });

  if (!process.env.ANTHROPIC_API_KEY || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "Server is not configured" }, { status: 500 });
  }

  const day = todayKey();
  const [issueRes, subRes] = await Promise.all([
    supabase
      .from("issues")
      .select("messages, closed, paid, turns")
      .eq("user_id", user.id)
      .eq("day", day)
      .maybeSingle(),
    supabase
      .from("subscriptions")
      .select("status, current_period_end, cancel_at_period_end")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);
  if (issueRes.error || subRes.error) {
    return NextResponse.json({ error: "Could not load" }, { status: 500 });
  }
  const row = issueRes.data;

  const ent = computeEntitlement(row, subRes.data);
  if (!ent.canChat) return NextResponse.json({ error: "payment_required" }, { status: 402 });
  if (row?.closed) return NextResponse.json({ error: "closed" }, { status: 403 });

  const history: Msg[] = (row?.messages as Msg[]) ?? [];
  const priorTurns = row?.turns ?? 0;
  const messages: Msg[] = [...history, { role: "user", content: message }];
  if (messages.length > MAX_MESSAGES) {
    return NextResponse.json({ error: "closed" }, { status: 403 });
  }

  // If anything in this visit suggests the person may be in danger, never cut the
  // conversation short and steer Gran Gran toward care and real help.
  let signal = detectSafetySignal(message);
  if (!signal) {
    for (const m of history) {
      if (m.role === "user") {
        const s = detectSafetySignal(m.content);
        if (s) {
          signal = s;
          break;
        }
      }
    }
  }

  const userTurns = messages.filter((m) => m.role === "user").length;
  const forceClose = userTurns >= MAX_USER_TURNS;
  const system = buildSystem({
    forceClose,
    safetyNote: signal ? SAFETY_NOTE[signal] : undefined,
  });

  try {
    const client = new Anthropic();
    const response = await client.messages.create({
      model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5",
      max_tokens: 700,
      system,
      messages,
    });

    const text = response.content
      .map((b) => (b.type === "text" ? b.text : ""))
      .join("")
      .trim();

    const reply = text.split(END).join("").trim();
    if (!reply) {
      return NextResponse.json({ error: "Gran Gran is unavailable" }, { status: 502 });
    }
    const closed = !signal && (text.includes(END) || forceClose);

    const admin = createAdminClient();
    const saved = [...messages, { role: "assistant" as const, content: reply }];

    let writeFailed = false;
    let conflict = false;
    if (row) {
      // Optimistic lock: only save if no other message landed while we were thinking.
      const { data: updated, error } = await admin
        .from("issues")
        .update({ messages: saved, closed, turns: priorTurns + 1 })
        .eq("user_id", user.id)
        .eq("day", day)
        .eq("turns", priorTurns)
        .select("id");
      if (error) writeFailed = true;
      else if (!updated || updated.length === 0) conflict = true;
    } else {
      const { error } = await admin
        .from("issues")
        .insert({ user_id: user.id, day, messages: saved, closed, turns: 1 });
      if (error) {
        if (error.code === "23505") conflict = true;
        else writeFailed = true;
      }
    }

    if (conflict) {
      return NextResponse.json(
        { error: "Gran Gran is still answering your last message. Give her a moment." },
        { status: 409 }
      );
    }
    if (writeFailed) {
      console.error("Save error for user", user.id);
      return NextResponse.json({ error: "Could not save" }, { status: 500 });
    }

    return NextResponse.json({ reply, done: closed });
  } catch (err) {
    console.error("Anthropic error", err);
    return NextResponse.json({ error: "Gran Gran is unavailable" }, { status: 502 });
  }
}

