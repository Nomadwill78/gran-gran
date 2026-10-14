import Link from "next/link";
import type { Metadata } from "next";
import { COMPANY_NAME, LEGAL_UPDATED, SUPPORT_EMAIL } from "../../lib/site";

export const metadata: Metadata = { title: "Privacy Policy | Gran Gran" };

export default function Privacy() {
  return (
    <main className="shell legal-page">
      <p>
        <Link href="/">Back to Gran Gran</Link>
      </p>
      <h1>Privacy Policy</h1>
      <p>Last updated {LEGAL_UPDATED}</p>

      <h2>What we collect</h2>
      <p>
        Your email address, the messages you send and receive in your conversations with Gran
        Gran, and whether you have paid or subscribed. We do not collect your card number. Stripe
        handles payments and sends us only a payment confirmation and a customer identifier.
      </p>

      <h2>How we use it</h2>
      <p>
        To sign you in, to show you your conversation, to generate Gran Gran&apos;s replies, to take
        payment, and to keep the service safe. We do not sell your information and we do not show
        ads.
      </p>

      <h2>Who processes it for us</h2>
      <p>
        Your messages are sent to Anthropic to generate Gran Gran&apos;s replies. Supabase stores
        your account and conversations. Stripe processes payments. Our hosting provider serves the
        site. Each handles data only to provide its service to us.
      </p>

      <h2>Cookies</h2>
      <p>We use only the cookies needed to keep you signed in. We do not use advertising cookies.</p>

      <h2>How long we keep it</h2>
      <p>
        Conversations are kept until you ask us to delete them. Payment records are kept as long as
        the law requires for accounting.
      </p>

      <h2>Your choices</h2>
      <p>
        You can ask us to delete your account and conversations at any time, or to send you a copy
        of your data.{" "}
        {SUPPORT_EMAIL ? (
          <>
            Email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
          </>
        ) : (
          "Contact the site operator."
        )}
      </p>

      <h2>Please do not share</h2>
      <p>
        Gran Gran is not a confidential service. Do not share passwords, card numbers, government
        ID numbers, or other information you would not want stored.
      </p>

      <h2>Children</h2>
      <p>
        The service is for adults 18 and older. If you believe a child has used it, contact us and
        we will delete the data.
      </p>

      <p>Operated by {COMPANY_NAME}.</p>
    </main>
  );
}
