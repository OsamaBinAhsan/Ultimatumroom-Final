import type { Metadata } from "next";
import ThemeScope from "@/components/layout/ThemeScope";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function Privacy() {
  return (
    <ThemeScope theme="core">
      <div className="wrap" style={{ padding: "56px var(--gutter) 80px" }}>
        <p className="kicker">Privacy policy · last updated 14 December 2026</p>
        <h1 className="display display-l" style={{ margin: "14px 0 32px" }}>Privacy</h1>
        <div className="prose">
          <h2>What we collect</h2>
          <ul>
            <li><strong>Account data:</strong> username, email address and a hashed password (we never store your password itself).</li>
            <li><strong>Guest play:</strong> if you play without an account we create an anonymous guest profile linked to a cookie so your coins and scores aren&apos;t lost.</li>
            <li><strong>Game data:</strong> the inputs from your solo runs (used to verify scores), scores, coin transactions and items you own.</li>
            <li><strong>Newsletter:</strong> if you download a guide, your email address and which guide you chose.</li>
            <li><strong>Messages:</strong> anything you send through the contact form.</li>
            <li><strong>Technical data:</strong> IP address for rate-limiting and abuse prevention, kept in short-lived counters.</li>
          </ul>
          <h2>Cookies</h2>
          <p>We use a sign-in cookie (<code>ur_session</code>) and, for blog reactions, an anonymous reader cookie (<code>ur_reader</code>). Both are essential to the features you use. If advertising is enabled, our ad partner (Google AdSense) may set its own cookies; where the law requires it we ask for consent first.</p>
          <h2>How we use it</h2>
          <p>To run your account and wallet, verify scores, pay tournament winners, send the guide and follow-up emails you asked for, answer messages, and keep the service secure. We don&apos;t sell personal data.</p>
          <h2>Who we share it with</h2>
          <p>Hosting and database providers, our email delivery provider, and (if enabled) our advertising partner. Sponsors who supply vouchers do not receive your personal data from us; you redeem codes with them directly.</p>
          <h2>Retention</h2>
          <p>Account data is kept while your account is open. Unused guest profiles may be deleted after 90 days. Newsletter data is deleted when you unsubscribe, apart from a record that you opted out.</p>
          <h2>Your rights</h2>
          <p>You can ask for a copy of your data, correction or deletion through the <a href="/contact">contact page</a>. Every email we send has a one-click unsubscribe link.</p>
          <p className="dim"><em>This policy is a starting template. Have it reviewed for the jurisdictions you operate in before launch.</em></p>
        </div>
      </div>
    </ThemeScope>
  );
}
