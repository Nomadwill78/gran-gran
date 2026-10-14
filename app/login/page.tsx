"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import GranGranPortrait from "../../components/GranGranPortrait";
import { createClient } from "../../lib/supabase/browser";

export default function Login() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("error") === "link") {
      setError("That sign-in link didn't work or has expired. Enter your email to get a new one.");
    }
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const address = email.trim();
    if (!address || loading) return;
    setLoading(true);
    setError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email: address,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    setLoading(false);
    if (error) {
      setError("We couldn't send the link. Check the email address and try again.");
      return;
    }
    setSent(true);
  }

  return (
    <main className="shell">
      <header className="masthead">
        <GranGranPortrait size={76} />
        <div>
          <h1>Gran Gran</h1>
          <p>Sign in with your email to sit down with her.</p>
        </div>
      </header>

      <section className="login">
        {sent ? (
          <p className="closed">
            Check your email for a sign-in link. Open it on this device to come on in.
          </p>
        ) : (
          <form onSubmit={submit} className="login-form">
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              disabled={loading}
            />
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <button type="submit" disabled={loading || !email.trim()}>
              {loading ? "Sending…" : "Email me a sign-in link"}
            </button>
            <p className="fine">No password. New here? The same link creates your account.</p>
            <p className="fine">
              Pay per visit, or save with a daily pass. By continuing you confirm you are 18 or
              older and agree to the <Link href="/terms">Terms</Link> and{" "}
              <Link href="/privacy">Privacy Policy</Link>.
            </p>
          </form>
        )}
      </section>
    </main>
  );
}
