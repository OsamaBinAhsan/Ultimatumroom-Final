import type { Metadata } from "next";
import ThemeScope from "@/components/layout/ThemeScope";

export const metadata: Metadata = { title: "About & Editorial Standards", description: "Who we are, how we test products, how we handle sponsorships and corrections, and how the arcade economy works." };

export default function About() {
  return (
    <ThemeScope theme="core">
      <div className="wrap" style={{ padding: "56px var(--gutter) 80px" }}>
        <p className="kicker">About</p>
        <h1 className="display display-l" style={{ margin: "14px 0 32px", maxWidth: 900 }}>A games room with an editorial desk attached.</h1>
        <div className="article-grid">
          <div className="prose">
            <p>UltimatumRoom is two things under one login: an arcade of instant browser games with a weekly coin tournament, and a set of editorial desks covering product reviews, style and fragrance, recipes, news and essays. Coins earned in the arcade can be spent on cosmetics, game gear and, when partners are live, real sponsor vouchers.</p>
            <h2 id="standards">Editorial standards</h2>
            <ul>
              <li><strong>Bottom line first.</strong> Every article opens with a three-point summary so you can decide whether to read on.</li>
              <li><strong>Tested means tested.</strong> Reviews state how long we used a product and what we measured. If we didn&apos;t test something, we say so.</li>
              <li><strong>Sponsorship is labelled.</strong> Paid partnerships carry a &quot;Sponsored&quot; badge and a disclosure above the fold. Sponsors never see or approve reviews before publication.</li>
              <li><strong>Affiliate links don&apos;t change verdicts.</strong> We may earn a commission from some links. Ratings are set before links are added.</li>
              <li><strong>News is sourced.</strong> Every dispatch links its primary source and shows timestamps in UTC.</li>
              <li><strong>Corrections are visible.</strong> If we get something wrong we fix it and note the update date. Send corrections via the <a href="/contact">contact page</a>.</li>
            </ul>
            <h2 id="fair-play">Fair play in the arcade</h2>
            <p>Scores are computed on our servers. Solo games send a replay of your inputs, which the server re-runs from the same random seed; multiplayer games are refereed by our game server. Coins earned from play are capped per day, and every tournament payout is logged publicly on the leaderboards page.</p>
            <h2>Rewarded ads</h2>
            <p>Where offered, watching a rewarded video can double the coins from one run. It never changes your score or leaderboard position.</p>
          </div>
          <aside className="cell card-pad hud" style={{ lineHeight: 2 }}>
            <div>Founded 2026</div>
            <div>Desks · Arcade, Reviews, Style Lab, Recipes, Newswire, Culture</div>
            <div><a href="/press">Media kit →</a></div>
            <div><a href="/contact">Contact →</a></div>
          </aside>
        </div>
      </div>
    </ThemeScope>
  );
}
