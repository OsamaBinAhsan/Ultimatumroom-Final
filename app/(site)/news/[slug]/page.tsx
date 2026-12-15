import { notFound } from "next/navigation";
import ThemeScope from "@/components/layout/ThemeScope";
import ArticleHeader from "@/components/editorial/ArticleHeader";
import Bluf from "@/components/editorial/Bluf";
import Prose from "@/components/editorial/Prose";
import QuoteClipper from "@/components/editorial/QuoteClipper";
import RelatedCluster from "@/components/editorial/RelatedCluster";
import SentimentPoll from "@/components/editorial/SentimentPoll";
import LocalTime from "@/components/editorial/LocalTime";
import NewsTicker from "@/components/editorial/NewsTicker";
import StructuredData from "@/components/seo/StructuredData";
import { getPost, siblings, pollTotals, listPosts, type NewsMeta } from "@/lib/posts";
import { postMetadata } from "@/lib/meta";
import { getCurrentUser } from "@/lib/auth";
import { queryOne } from "@/lib/db";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/news/[slug]">) {
  return postMetadata(await getPost("news", (await params).slug));
}

export default async function NewsArticle({ params }: PageProps<"/news/[slug]">) {
  const post = await getPost("news", (await params).slug);
  if (!post) notFound();
  const m = post.meta as NewsMeta;
  const [sibs, totals, user, latest] = await Promise.all([siblings(post), pollTotals(post.id), getCurrentUser(), listPosts("news", 8)]);
  const vote = user && !user.isGuest ? await queryOne<{ choice: string }>(`SELECT choice FROM dbo.poll_votes WHERE post_id = @p AND user_id = @u`, { p: post.id, u: user.id }) : null;
  const url = `${siteUrl()}/news/${post.slug}`;
  return (
    <ThemeScope theme="news">
      <NewsTicker posts={latest} />
      <StructuredData type="NewsArticle" data={{ title: post.title, description: post.excerpt, publishedAt: post.publishedAt, updatedAt: post.updatedAt, authorName: post.authorName, url }} />
      <article className="wrap">
        <ArticleHeader post={post} kicker={m.dateline ? `${m.dateline} — Newswire` : "Newswire"} serif extra={m.breaking ? <span className="badge badge-solid">Breaking</span> : null} />
        <div className="row hud" style={{ marginTop: 12, gap: 16 }}>
          <span>Dateline</span>
          {post.publishedAt && <LocalTime iso={new Date(post.publishedAt).toISOString()} />}
          <span>· Source: <a href={m.sourceUrl} target="_blank" rel="noopener" className="badge" style={{ color: "var(--accent-2)" }}>{m.sourceName} ↗</a></span>
        </div>
        <div className="article-grid" style={{ marginTop: 24 }}>
          <div>
            <Bluf items={post.bluf} />
            <Prose markdown={post.body} />
            <SentimentPoll postId={post.id} question={m.pollQuestion} initial={totals} signedIn={!!user && !user.isGuest} voted={vote?.choice ?? null} />
            <RelatedCluster post={post} siblings={sibs} />
          </div>
          <aside className="hud" style={{ position: "sticky", top: 84 }}>
            <div className="kicker" style={{ marginBottom: 8 }}>Tip</div>
            <p style={{ textTransform: "none", letterSpacing: 0, fontSize: 13 }}>Select any sentence in the article to copy or share it as a quote.</p>
          </aside>
        </div>
        <div style={{ height: 64 }} />
      </article>
      <QuoteClipper title={post.title} url={url} />
    </ThemeScope>
  );
}
