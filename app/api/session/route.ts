import { NextResponse } from "next/server";
import { createClient } from "../../../lib/supabase/server";
import { todayKey } from "../../../lib/day";
import { getPlans } from "../../../lib/pricing";
import { computeEntitlement } from "../../../lib/entitlement";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const [issueRes, subRes] = await Promise.all([
    supabase
      .from("issues")
      .select("messages, closed, paid")
      .eq("user_id", user.id)
      .eq("day", todayKey())
      .maybeSingle(),
    supabase
      .from("subscriptions")
      .select("plan, status, current_period_end, cancel_at_period_end")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  if (issueRes.error || subRes.error) {
    return NextResponse.json({ error: "Could not load" }, { status: 500 });
  }

  const ent = computeEntitlement(issueRes.data, subRes.data);
  const plans = getPlans();

  return NextResponse.json({
    email: user.email ?? "",
    messages: issueRes.data?.messages ?? [],
    closed: issueRes.data?.closed ?? false,
    paid: ent.canChat,
    subscribed: ent.subscribed,
    renewsAt: ent.subscribed ? subRes.data?.current_period_end ?? null : null,
    cancelsAtPeriodEnd: ent.subscribed ? !!subRes.data?.cancel_at_period_end : false,
    hasBilling: !!subRes.data,
    plans: Object.values(plans).map((p) => ({
      id: p.id,
      name: p.name,
      tagline: p.tagline,
      cents: p.cents,
      interval: p.interval,
      perks: p.perks,
      featured: !!p.featured,
    })),
  });
}

