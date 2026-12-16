import type { Metadata } from "next";
import Link from "next/link";
import ThemeScope from "@/components/layout/ThemeScope";
import FilterGrid from "@/components/editorial/FilterGrid";
import { toCard, readMins } from "@/components/editorial/PostCard";
import { listPosts, type BlogMeta } from "@/lib/posts";
import { fmtDate } from "@/lib/site";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Culture Hub: Essays & Commentary", description: "Long-form essays on games, food, style and the internet, with the bottom line up front." };

export default async function BlogsHub() {
  const posts = await listPosts("blogs");
  const lead = posts[0];
  const authors = [...new Set(posts.map((p) => p.authorName))];
  return (
    <ThemeScope theme="blogs">
      <section className="wrap" style={{ padding: "56px var(--gutter) 24px" }}>
        <p className="kicker">Culture Hub</p>
        <h1 className="serif" style={{ fontSize: "clamp(48px, 8vw, 112px)", lineHeight: 0.9, margin: "14px 0" }}>Essays, slowly.</h1>
      </section>
      {lead && (
        <section className="wrap">
          <Link href={`/blogs/${lead.slug}`} className="grid-lines card-link" style={{ gridTemplateColumns: "3fr 2fr" }}>
            <div className="card-pad" style={{ padding: 32 }}>
              <span className="kicker">Cover essay · {(lead.meta as BlogMeta).category}</span>
              <h2 className="serif" style={{ fontSize: "clamp(32px, 4vw, 56px)", lineHeight: 1, margin: "12px 0" }}>{lead.title}</h2>
              <p className="dim" style={{ fontSize: 18 }}>{lead.excerpt}</p>
            </div>
            <div className="card-pad" style={{ padding: 32, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <ol style={{ margin: 0, paddingLeft: 18 }}>{lead.bluf.map((b) => <li key={b} style={{ marginBottom: 8 }}>{b}</li>)}</ol>
              <div className="row hud"><span>{lead.authorName}</span><span>·</span><span>{fmtDate(lead.publishedAt)}</span><span>·</span><span className="badge">{readMins(lead.body)} min read</span></div>
            </div>
          </Link>
        </section>
      )}
      <section className="section" style={{ borderTop: 0 }}>
        <div className="wrap">
          <FilterGrid cards={posts.slice(1).map(toCard)} layout="even" groups={[{ key: "category", label: "Category" }]} empty="More essays soon." />
          <div className="section-head" style={{ marginTop: 56 }}><h2 className="serif" style={{ fontSize: 32, margin: 0 }}>Contributors</h2></div>
          <div className="grid-lines" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))" }}>
            {authors.map((a) => (
              <div key={a} className="card-pad row"><span className="brand-mark" style={{ width: 40, height: 40 }}>{a.slice(0, 2).toUpperCase()}</span><div><strong>{a}</strong><div className="hud">{posts.filter((p) => p.authorName === a).length} essays</div></div></div>
            ))}
          </div>
        </div>
      </section>
    </ThemeScope>
  );
}
