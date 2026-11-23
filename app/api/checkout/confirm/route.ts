import { NextRequest, NextResponse } from "next/server";
import { createClient } from "../../../../lib/supabase/server";
import { getStripe } from "../../../../lib/stripe";
import { handleCheckoutCompleted } from "../../../../lib/payments";

export const runtime = "nodejs";

// Called when the person returns from Stripe, so they don't wait on the webhook.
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
  const sessionId = typeof body?.session_id === "string" ? body.session_id : "";
  if (!sessionId.startsWith("cs_")) {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }

  try {
    const session = await getStripe().checkout.sessions.retrieve(sessionId);
    if (session.metadata?.user_id !== user.id) {
      return NextResponse.json({ error: "Not your payment" }, { status: 403 });
    }
    if (session.payment_status !== "paid" && session.payment_status !== "no_payment_required") {
      return NextResponse.json({ paid: false });
    }
    const paid = await handleCheckoutCompleted(session);
    return NextResponse.json({ paid });
  } catch (err) {
    console.error("Confirm error", err);
    return NextResponse.json({ paid: false });
  }
}

