"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import GranGranPortrait from "../components/GranGranPortrait";
import { GREETINGS, PROFILE, SEND_OFFS } from "../lib/profile";
import { formatPrice } from "../lib/pricing";

type Msg = { role: "user" | "assistant"; content: string };

type PlanView = {
  id: "visit" | "monthly" | "annual";
  name: string;
  tagline: string;
  cents: number;
  interval: "once" | "month" | "year";
  perks: string[];
  featured: boolean;
};

type SessionData = {
  email: string;
  messages: Msg[];
  closed: boolean;
  paid: boolean;
  subscribed: boolean;
  renewsAt: string | null;
  cancelsAtPeriodEnd: boolean;
  hasBilling: boolean;
  plans: PlanView[];
};

function priceLine(p: PlanView): string {
  if (p.interval === "once") return `${formatPrice(p.cents)} per visit`;
  if (p.interval === "month") return `${formatPrice(p.cents)} per month`;
  return `${formatPrice(p.cents)} per year (about ${formatPrice(Math.round(p.cents / 12))} a month)`;
}

function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default function Home() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [paid, setPaid] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [renewsAt, setRenewsAt] = useState<string | null>(null);
  const [cancelsAtPeriodEnd, setCancelsAtPeriodEnd] = useState(false);
  const [hasBilling, setHasBilling] = useState(false);
  const [plans, setPlans] = useState<PlanView[]>([]);
  const [payingPlan, setPayingPlan] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [email, setEmail] = useState("");
  const [greeting, setGreeting] = useState(GREETINGS[0]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setGreeting(GREETINGS[Math.floor(Math.random() * GREETINGS.length)]);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        // Returning from Stripe: confirm the payment before loading the conversation.
        const sessionId = new URLSearchParams(window.location.search).get("session_id");
        let confirmedPaid: boolean | null = null;
        if (sessionId) {
          try {
            const res = await fetch("/api/checkout/confirm", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ session_id: sessionId }),
            });
            if (res.status === 401) {
              window.location.href = "/login";
              return;
            }
            const data = await res.json();
            confirmedPaid = !!data.paid;
          } catch {
            confirmedPaid = false;
          }
          window.history.replaceState(null, "", "/");
        }

        const res = await fetch("/api/session");
        if (res.status === 401) {
          window.location.href = "/login";
          return;
        }
        if (!res.ok) throw new Error("load failed");
        const s: SessionData = await res.json();
        setMessages(s.messages);
        setDone(s.closed);
        setPaid(s.paid);
        setSubscribed(s.subscribed);
        setRenewsAt(s.renewsAt);
        setCancelsAtPeriodEnd(s.cancelsAtPeriodEnd);
        setHasBilling(s.hasBilling);
        setPlans(s.plans);
        setEmail(s.email);
        if (confirmedPaid === false && !s.paid) {
          setNotice(
            "We haven't received your payment yet. If you just paid, wait a minute and refresh the page."
          );
        }
      } catch {
        setError("Couldn't load your conversation. Refresh the page to try again.");
      } finally {
        setReady(true);
      }
    })();
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading, done]);

  async function pay(plan: string) {
    if (payingPlan) return;
    setPayingPlan(plan);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      if (res.status === 401) {
        window.location.href = "/login";
        return;
      }
      if (res.status === 409) {
        // Already covered (paid today or subscribed). Reload to pick up the new state.
        window.location.reload();
        return;
      }
      const data: { url?: string } = await res.json();
      if (!res.ok || !data.url) throw new Error("checkout failed");
      window.location.href = data.url;
    } catch {
      setError("We couldn't start checkout. Try again in a moment.");
      setPayingPlan(null);
    }
  }

  async function manageBilling() {
    setError(null);
    try {
      const res = await fetch("/api/billing/portal", { method: "POST" });
      const data: { url?: string } = await res.json();
      if (!res.ok || !data.url) throw new Error("portal failed");
      window.location.href = data.url;
    } catch {
      setError("We couldn't open your billing page. Try again in a moment.");
    }
  }

  async function send() {
    const text = input.trim();
    if (!text || loading || done) return;
    const previous = messages;
    setMessages([...messages, { role: "user", content: text }]);
    setInput("");
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });
      if (res.status === 401) {
        window.location.href = "/login";
        return;
      }
      if (res.status === 402) {
        setMessages(previous);
        setInput(text);
        setPaid(false);
        return;
      }
      if (res.status === 403) {
        setMessages(previous);
        setDone(true);
        return;
      }
      if (res.status === 409) {
        setMessages(previous);
        setInput(text);
        setError("Gran Gran is still answering your last message. Give her a moment, then send again.");
        return;
      }
      if (!res.ok) throw new Error("bad response");
      const data: { reply: string; done: boolean } = await res.json();
      setMessages((m) => [...m, { role: "assistant", content: data.reply }]);
      setDone(data.done);
    } catch {
      setMessages(previous);
      setInput(text);
      setError("Gran Gran couldn't answer just now. Check your connection and send again.");
    } finally {
      setLoading(false);
    }
  }

  const single = plans.find((p) => p.id === "visit");

  return (
    <main className="shell">
      <header className="masthead">
        <GranGranPortrait size={76} />
        <div className="masthead-text">
          <h1>Gran Gran</h1>
          <p>Tell her what&apos;s weighing on you. She&apos;ll ask what she needs to ask.</p>
        </div>
      </header>

      <details className="about">
        <summary>Meet Gran Gran</summary>
        <p className="about-name">
          {PROFILE.fullName}, {PROFILE.age}
        </p>
        <p>{PROFILE.summary}</p>
        {PROFILE.paragraphs.map((t, i) => (
          <p key={i}>{t}</p>
        ))}
      </details>

      <div className="account">
        <span>{email ? `Signed in as ${email}` : ""}</span>
        <form action="/auth/signout" method="post">
          <button type="submit" className="link">
            Sign out
          </button>
        </form>
      </div>

      {subscribed && (
        <div className="account plan-status">
          <span>
            {cancelsAtPeriodEnd && renewsAt
              ? `Your pass ends ${shortDate(renewsAt)}.`
              : renewsAt
                ? `Your pass renews ${shortDate(renewsAt)}.`
                : "Your pass is active."}
          </span>
          {hasBilling && (
            <button type="button" className="link" onClick={manageBilling}>
              Manage billing
            </button>
          )}
        </div>
      )}

      <section className="thread" aria-live="polite" aria-label="Conversation with Gran Gran">
        <div className="row granny">
          <div className="bubble">{greeting}</div>
        </div>
        {messages.map((m, i) => (
          <div key={i} className={`row ${m.role === "user" ? "you" : "granny"}`}>
            <div className="bubble">{m.content}</div>
          </div>
        ))}
        {loading && (
          <div className="row granny">
            <div className="bubble thinking">Gran Gran is thinking it over…</div>
          </div>
        )}
        {done && (
          <p className="closed">{subscribed ? SEND_OFFS.subscriber : SEND_OFFS.visit}</p>
        )}
        <div ref={endRef} />
      </section>

      {ready && !done && !paid && (
        <section className="paywall" aria-label="Choose how to sit down with Gran Gran">
          <h2>Pull up a chair</h2>
          <p>
            Pick how you want to visit. Every visit is a real conversation: she asks, she listens,
            then she tells you the truth.
          </p>
          {notice && <p className="notice">{notice}</p>}
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <div className="plans">
            {plans.map((p) => (
              <div key={p.id} className={`plan${p.featured ? " featured" : ""}`}>
                {p.featured && <span className="badge">Most popular</span>}
                <h3>{p.name}</h3>
                <p className="plan-price">{priceLine(p)}</p>
                <p className="plan-tag">{p.tagline}</p>
                <ul>
                  {p.perks.map((perk) => (
                    <li key={perk}>{perk}</li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => pay(p.id)}
                  disabled={!!payingPlan}
                  aria-label={`${p.name}, ${priceLine(p)}`}
                >
                  {payingPlan === p.id
                    ? "Opening checkout…"
                    : p.interval === "once"
                      ? `Visit for ${formatPrice(p.cents)}`
                      : `Get the ${p.name}`}
                </button>
              </div>
            ))}
          </div>
          {single && (
            <p className="fine">
              Secure checkout by Stripe. Passes renew until you cancel, and you can cancel any time
              from this page. One visit per day on every plan.
            </p>
          )}
        </section>
      )}

      {ready && !done && paid && (
        <form
          className="composer"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <label htmlFor="issue" className="sr-only">
            Your message to Gran Gran
          </label>
          <textarea
            id="issue"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            placeholder={messages.length === 0 ? "What's on your mind?" : "Answer Gran Gran…"}
            rows={3}
            maxLength={2000}
            disabled={loading}
          />
          <button type="submit" disabled={loading || !input.trim()}>
            Send
          </button>
        </form>
      )}

      {ready && (done || paid) && error && !(paid && !done) && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <footer className="fine">
        Gran Gran is an AI character, not a real person, and her advice is not medical, legal, or
        financial advice. In an emergency call 911. For crisis support in the US, call or text
        988.
        <nav className="legal">
          <Link href="/terms">Terms</Link>
          <Link href="/privacy">Privacy</Link>
        </nav>
      </footer>
    </main>
  );
}
