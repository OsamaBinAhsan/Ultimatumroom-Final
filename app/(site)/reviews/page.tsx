import type { Metadata } from "next";
import Link from "next/link";
import ThemeScope from "@/components/layout/ThemeScope";
import SpecGrid from "@/components/fx/SpecGrid";
import FilterGrid from "@/components/editorial/FilterGrid";
import { toCard } from "@/components/editorial/PostCard";
import { Stars } from "@/components/reviews/ReviewParts";
import { listPosts, type ReviewMeta } from "@/lib/posts";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Reviews & Deals", description: "Hands-on product reviews with real test durations, spec comparisons, clear verdicts and partner deals." };

export default async function ReviewsHub() {
  const posts = await listPosts("reviews");
  const top = [...posts].sort((a, b) => (b.meta as ReviewMeta).rating - (a.meta as ReviewMeta).rating).slice(0, 3);
  return (
    <ThemeScope theme="reviews">
      <section className="asym" style={{ borderLeft: 0, borderRight: 0 }}>
        <div className="hero-pad">
          <p className="kicker">The Lab · Reviews & sponsored deals</p>
          <h1 className="display display-l" style={{ margin: "14px 0" }}>We test it.<br />Then we tell you.</h1>
          <p className="dim" style={{ maxWidth: 520, fontSize: 18 }}>Every review lists how long we used the product, what we measured, and who should skip it. Sponsored pieces are labelled above the fold.</p>
          <Link href="/about#standards" className="btn" style={{ marginTop: 12 }}>How we test</Link>
        </div>
        <div style={{ minHeight: 360 }}><SpecGrid labels={posts.flatMap((p) => (p.meta as ReviewMeta).specs.map((s) => s.label)).slice(0, 14)} /></div>
      </section>

      {top.length > 0 && (
        <section className="section" style={{ borderTop: 0 }}>
          <div className="wrap">
            <div className="section-head"><h2 className="display display-m">Top-rated gear</h2><span className="hud">Highest verdicts</span></div>
            <div className="grid-lines" style={{ gridTemplateColumns: `repeat(${top.length}, minmax(0,1fr))` }}>
              {top.map((p, i) => { const m = p.meta as ReviewMeta; return (
                <Link key={p.id} href={`/reviews/${p.slug}`} className="card-link card-pad">
                  <div className="row between"><span className="hud">#{i + 1} · {m.category}</span><span className="badge" style={{ color: "var(--good)" }}>Tested & verified</span></div>
                  <div className="display" style={{ fontSize: 64, color: "var(--accent)", margin: "12px 0 4px" }}>{m.rating.toFixed(1)}</div>
                  <Stars value={m.rating} />
                  <h3 style={{ margin: "12px 0 6px", fontSize: 20 }}>{m.productName}</h3>
                  <p className="dim" style={{ margin: 0, fontSize: 15 }}>{m.verdict}</p>
                </Link>); })}
            </div>
          </div>
        </section>
      )}

      <section className="section">
        <div className="wrap">
          <div className="section-head"><h2 className="display display-m">All reviews</h2></div>
          <FilterGrid cards={posts.map(toCard)} groups={[{ key: "category", label: "Category" }, { key: "stars", label: "Rating", options: ["4", "3"], match: "min" }]} empty="No reviews published yet." />
        </div>
      </section>
    </ThemeScope>
  );
}
