import Link from "next/link";
import { listAllForAdmin, VERTICALS, type Vertical } from "@/lib/posts";
import { fmtUtc } from "@/lib/site";

export default async function ContentList({ searchParams }: PageProps<"/admin/content">) {
  const sp = await searchParams;
  const v = VERTICALS.includes(sp.v as Vertical) ? (sp.v as Vertical) : undefined;
  const posts = await listAllForAdmin(v);
  return (
    <div className="admin-page">
      <header className="admin-head">
        <div><p className="kicker">{posts.length} posts</p><h1 className="display display-m">Content</h1></div>
        <Link className="btn btn-solid" href="/admin/content/new">New post</Link>
      </header>
      <nav className="row" style={{ gap: 6, flexWrap: "wrap" }}>
        <Link className={`pill${!v ? " on" : ""}`} href="/admin/content">All</Link>
        {VERTICALS.map((x) => <Link key={x} className={`pill${v === x ? " on" : ""}`} href={`/admin/content?v=${x}`}>{x === "fashion" ? "Style Lab" : x}</Link>)}
      </nav>
      <div className="table-scroll">
        <table className="table">
          <thead><tr><th>Title</th><th>Vertical</th><th>Status</th><th>Goes live / updated (UTC)</th></tr></thead>
          <tbody>
            {posts.map((p) => (
              <tr key={p.id}>
                <td><Link href={`/admin/content/${p.id}`}>{p.title}</Link></td>
                <td className="hud">{p.vertical}</td>
                <td><span className="badge" style={{ color: p.status === "PUBLISHED" ? "var(--accent-2)" : p.status === "SCHEDULED" ? "var(--accent)" : undefined }}>{p.status.toLowerCase()}</span></td>
                <td className="hud dim">{p.status === "SCHEDULED" ? fmtUtc(p.scheduledFor) : fmtUtc(p.updatedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
