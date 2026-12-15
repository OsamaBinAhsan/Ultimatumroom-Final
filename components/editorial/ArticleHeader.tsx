import { fmtDate, fmtUtc } from "@/lib/site";
import type { Post } from "@/lib/posts";

export default function ArticleHeader({ post, kicker, extra, serif = false }: { post: Post; kicker: string; extra?: React.ReactNode; serif?: boolean }) {
  return (
    <header style={{ padding: "48px 0 8px" }}>
      <div className="row" style={{ marginBottom: 18 }}>
        <span className="kicker">{kicker}</span>
        {extra}
      </div>
      <h1 className={serif ? "serif" : "display"} style={{ fontSize: "clamp(34px, 5vw, 64px)", lineHeight: 1.02, margin: 0, maxWidth: 980, letterSpacing: "-0.03em" }}>{post.title}</h1>
      <p className="dim" style={{ fontSize: 19, maxWidth: 760, margin: "18px 0 0" }}>{post.excerpt}</p>
      <div className="row hud" style={{ marginTop: 20 }}>
        <span>By {post.authorName}</span><span>·</span>
        <time dateTime={post.publishedAt ? new Date(post.publishedAt).toISOString() : undefined} title={fmtUtc(post.publishedAt)}>{fmtDate(post.publishedAt)}</time>
        {post.updatedAt && post.publishedAt && new Date(post.updatedAt).getTime() - new Date(post.publishedAt).getTime() > 86400000 && <><span>·</span><span>Updated {fmtDate(post.updatedAt)}</span></>}
      </div>
    </header>
  );
}
