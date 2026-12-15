import type { Metadata } from "next";
import Link from "next/link";
import ThemeScope from "@/components/layout/ThemeScope";
import ShaderHero from "@/components/fx/ShaderHero";
import FilterGrid from "@/components/editorial/FilterGrid";
import { toCard } from "@/components/editorial/PostCard";
import LeadMagnet from "@/components/fashion/LeadMagnet";
import { listPosts, type FashionMeta } from "@/lib/posts";
import { LEAD_MAGNETS } from "@/lib/leads";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Style Lab: Wardrobe, Grooming & Fragrance Chemistry", description: "Wardrobe essentials, daily style rotations, grooming and the chemistry of fragrance, explained plainly." };

const CLUSTERS = ["Wardrobe Essentials", "Fragrance Chemistry", "Performance & Care", "Raw Materials"] as const;

export default async function FashionHub() {
  const posts = await listPosts("fashion");
  const lookbook = posts.slice(0, 4);
  const fragrance = posts.filter((p) => (p.meta as FashionMeta).category === "Fragrance Chemistry");
  const collections = posts.flatMap((p) => (p.meta as FashionMeta).styleGrid.map((s) => ({ ...s, post: p }))).slice(0, 8);
  return (
    <ThemeScope theme="fashion">
      <section style={{ position: "relative", minHeight: 520, borderBottom: "1px solid var(--line)" }}>
        <div style={{ position: "absolute", inset: 0 }}><ShaderHero variant="silk" c1="#b37d4e" c2="#ffffff" bg="#fbf9f5" scale={2} /></div>
        <div className="wrap" style={{ position: "relative", padding: "96px var(--gutter) 56px" }}>
          <p className="kicker">Style Lab · Fashion, grooming & fragrance</p>
          <h1 className="serif" style={{ fontSize: "clamp(48px, 8vw, 120px)", lineHeight: 0.92, margin: "16px 0", maxWidth: 900 }}>Dress well.<br /><em>Smell like you meant it.</em></h1>
          <p style={{ maxWidth: 520, fontSize: 18 }}>Field-tested wardrobe advice and the chemistry behind every scent note, organised into four clusters.</p>
          <div className="row" style={{ marginTop: 16 }}>{CLUSTERS.map((c) => <span key={c} className="pill" style={{ background: "rgba(251,249,245,0.8)" }}>{c}</span>)}</div>
        </div>
      </section>

      {lookbook.length > 0 && (
        <section className="section" style={{ borderTop: 0 }}>
          <div className="wrap">
            <div className="section-head"><h2 className="serif" style={{ fontSize: 44, margin: 0 }}>Lookbook</h2><span className="hud">Latest edits</span></div>
            <div className="tile-grid">
              {lookbook.map((p, i) => { const m = p.meta as FashionMeta; return (
                <Link key={p.id} href={`/fashion/${p.slug}`} className={`card-link ${["span-7", "span-5", "span-4", "span-8"][i]}`} style={{ display: "flex", flexDirection: "column" }}>
                  <div style={{ display: "flex", height: i === 0 ? 260 : 180 }}>{m.styleGrid.slice(0, 5).map((s) => <span key={s.name} style={{ flex: 1, background: s.swatch }} />)}</div>
                  <div className="card-pad"><span className="kicker">{m.category} · {m.season}</span><h3 className="serif" style={{ fontSize: i === 0 ? 34 : 24, margin: "8px 0", lineHeight: 1.1 }}>{p.title}</h3><p className="dim" style={{ margin: 0 }}>{p.excerpt}</p></div>
                </Link>); })}
            </div>
          </div>
        </section>
      )}

      <section className="section">
        <div className="wrap asym" style={{ padding: 0 }}>
          <div className="card-pad">
            <span className="kicker">Fragrance chemistry index</span>
            <h2 className="serif" style={{ fontSize: 40, margin: "8px 0 16px" }}>How scent works</h2>
            {fragrance.length === 0 ? <p className="dim">Guides coming soon.</p> : fragrance.map((p) => (
              <Link key={p.id} href={`/fashion/${p.slug}`} className="list-row" style={{ gridTemplateColumns: "1fr auto" }}><h3 className="serif" style={{ margin: 0, fontSize: 22 }}>{p.title}</h3><span className="hud">Read →</span></Link>
            ))}
          </div>
          <div className="card-pad">
            <span className="kicker">Shoppable collections</span>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 1, background: "var(--line)", marginTop: 12 }}>
              {collections.map((c) => (
                <Link key={c.post.id + c.name} href={`/fashion/${c.post.slug}`} style={{ background: "var(--bg)", padding: 12, textDecoration: "none" }}>
                  <span className="swatch" style={{ background: c.swatch, height: 56 }} />
                  <div style={{ fontSize: 14, marginTop: 6 }}>{c.name}</div>
                  <div className="hud">{c.brand}</div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section-head"><h2 className="serif" style={{ fontSize: 44, margin: 0 }}>All guides</h2></div>
          <FilterGrid cards={posts.map(toCard)} groups={[{ key: "category", label: "Cluster" }, { key: "season", label: "Season" }]} layout="even" empty="No guides published yet." />
          <LeadMagnet slug={LEAD_MAGNETS[0].slug} title={LEAD_MAGNETS[0].title} pitch={LEAD_MAGNETS[0].pitch} />
        </div>
      </section>
    </ThemeScope>
  );
}
