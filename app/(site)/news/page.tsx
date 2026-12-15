import type { Metadata } from "next";
import { postDate } from "@/lib/site";
import Link from "next/link";
import ThemeScope from "@/components/layout/ThemeScope";
import NewsTicker from "@/components/editorial/NewsTicker";
import NewsprintCollage from "@/components/fx/NewsprintCollage";
import { listPosts, type NewsMeta } from "@/lib/posts";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Newswire: Gaming, Tech & Platform Dispatches", description: "Fast, sourced dispatches with a three-line summary up top and timestamps in UTC and your local time." };

export default async function NewsHub() {
  const posts = await listPosts("news");
  return (
    <ThemeScope theme="news">
      <NewsTicker posts={posts.slice(0, 8)} />
      <section className="asym" style={{ borderLeft: 0, borderRight: 0, borderTop: 0 }}>
        <div className="hero-pad">
          <p className="kicker">Newswire</p>
          <h1 className="serif" style={{ fontSize: "clamp(48px, 8vw, 112px)", lineHeight: 0.9, margin: "14px 0" }}>The wire.</h1>
          <p className="dim" style={{ maxWidth: 480, fontSize: 18 }}>Short, sourced dispatches. Three-line summary first, source linked, timestamps in UTC.</p>
        </div>
        <NewsprintCollage items={posts.slice(0, 5).map((p) => ({ title: p.title, href: `/news/${p.slug}`, kicker: (p.meta as NewsMeta).breaking ? "Breaking" : (p.meta as NewsMeta).sourceName }))} />
      </section>
      <section className="section" style={{ borderTop: 0 }}>
        <div className="wrap">
          <div className="section-head"><h2 className="serif" style={{ fontSize: 40, margin: 0 }}>Latest dispatches</h2><span className="hud">All times UTC</span></div>
          {posts.length === 0 && <div className="empty">No dispatches yet.</div>}
          {posts.map((p) => { const m = p.meta as NewsMeta; const d = postDate(p.publishedAt); return (
            <Link key={p.id} href={`/news/${p.slug}`} className="list-row">
              <span className="mono tabnum" style={{ color: "var(--accent)" }}>{d.toISOString().slice(0, 10)}<br />{d.toISOString().slice(11, 16)} UTC</span>
              <div>
                <div className="row" style={{ marginBottom: 6 }}>{m.breaking && <span className="badge badge-solid">Breaking</span>}<span className="badge" style={{ color: "var(--ink-dim)" }}>{m.sourceName}</span></div>
                <h3 className="serif" style={{ margin: 0, fontSize: 26, lineHeight: 1.15 }}>{p.title}</h3>
                <p className="dim" style={{ margin: "6px 0 0" }}>{p.excerpt}</p>
              </div>
              <span className="hud">Read →</span>
            </Link>); })}
        </div>
      </section>
    </ThemeScope>
  );
}
