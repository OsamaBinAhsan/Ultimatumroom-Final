import type { Metadata } from "next";
import ThemeScope from "@/components/layout/ThemeScope";
import ContactForm from "@/components/trust/ContactForm";
import { platformStats } from "@/lib/stats";
import { n } from "@/lib/site";
import { GAMES } from "@/lib/games/registry";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Press & Media Kit", description: "Live audience metrics, ad formats and partnership options." };

export default async function Press() {
  const s = await platformStats();
  return (
    <ThemeScope theme="core">
      <div className="wrap" style={{ padding: "56px var(--gutter) 80px" }}>
        <p className="kicker">Press & media kit</p>
        <h1 className="display display-l" style={{ margin: "14px 0 24px" }}>Numbers, straight from the database.</h1>
        <p className="dim" style={{ maxWidth: 640 }}>These figures are counted live from our own records when this page loads. We don&apos;t round up and we don&apos;t include bots or guest sessions in registered players.</p>
        <div className="grid-lines" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", margin: "28px 0 48px" }}>
          {[["Registered players", s.players], ["Verified game runs (7 days)", s.runs7], ["Verified game runs (all time)", s.runsAll], ["Published articles", s.posts], ["Newsletter subscribers", s.subs], ["Coins paid in tournaments", s.payouts]].map(([k, v]) => (
            <div key={k} className="card-pad"><span className="hud">{k}</span><div className="display tabnum" style={{ fontSize: 44 }}>{n(Number(v))}</div></div>
          ))}
        </div>
        <div className="asym">
          <div className="card-pad prose">
            <h2 style={{ marginTop: 0 }}>Partnership formats</h2>
            <ul>
              <li><strong>Sponsored game.</strong> Your brand on one of {GAMES.length} titles, its page and its weekly board.</li>
              <li><strong>Prize pool.</strong> Fund or add to a Sunday tournament payout.</li>
              <li><strong>Voucher pool.</strong> Supply single-use codes that players buy with earned coins. You get redemptions from engaged players, not clicks.</li>
              <li><strong>Sponsored review.</strong> Clearly labelled, editorially independent, with FTC disclosure.</li>
              <li><strong>Display.</strong> Programmatic and direct-sold units on editorial pages; no ads inside game canvases.</li>
            </ul>
            <h2>Brand assets</h2>
            <p>Name: UltimatumRoom (one word, capital U and R). Primary colours: Obsidian #07080A, Electric Cyan #00F0FF, Neon Magenta #FF0077, Gold #EAB308.</p>
          </div>
          <div className="card-pad"><h2 style={{ marginTop: 0, fontSize: 20 }}>Brand inquiry</h2><ContactForm defaultTopic="sponsorship" /></div>
        </div>
      </div>
    </ThemeScope>
  );
}
