import type { Metadata } from "next";
import ThemeScope from "@/components/layout/ThemeScope";
import { PAYOUT_TIERS } from "@/lib/platform";

export const metadata: Metadata = { title: "Terms of Use & Disclosures" };

export default function Terms() {
  return (
    <ThemeScope theme="core">
      <div className="wrap" style={{ padding: "56px var(--gutter) 80px" }}>
        <p className="kicker">Terms of use · last updated 14 December 2026</p>
        <h1 className="display display-l" style={{ margin: "14px 0 32px" }}>Terms & disclosures</h1>
        <div className="prose">
          <h2>Coins</h2>
          <p>Coins are a virtual currency with no cash value. They can&apos;t be bought, sold, transferred between accounts or exchanged for money. We may change prices and rewards, and we may remove coins obtained through cheating, bugs or abuse.</p>
          <h2>Weekly tournament</h2>
          <p>Each game has a weekly board that closes Sunday 23:59:59 UTC. Your single best verified score counts; ties go to whoever reached it first. Top-10 payouts: {Object.entries(PAYOUT_TIERS).map(([r, c]) => `#${r} ${c}`).join(", ")} coins. Payouts are made automatically after the week closes.</p>
          <h2>Fair play</h2>
          <p>No bots, scripts, modified clients, multi-accounting or collusion. Coins from gameplay are capped per day. We may void scores and payouts that break these rules.</p>
          <h2>Sponsor vouchers</h2>
          <p>Vouchers are supplied by partners, are single-use, limited in number and subject to the partner&apos;s own terms. Once a code is revealed it can&apos;t be returned for coins.</p>
          <h2 id="affiliates">Affiliate & sponsorship disclosure</h2>
          <p>Some links on UltimatumRoom are affiliate links: if you buy through them we may earn a commission at no extra cost to you. Sponsored reviews and partner content are labelled as such above the fold. Neither affects our ratings, which are set before links are added.</p>
          <h2>Content</h2>
          <p>Articles are for general information. Recipes list common allergens in their ingredients; check labels for your own needs.</p>
          <p className="dim"><em>These terms are a starting template. Have them reviewed for the jurisdictions you operate in before launch.</em></p>
        </div>
      </div>
    </ThemeScope>
  );
}
