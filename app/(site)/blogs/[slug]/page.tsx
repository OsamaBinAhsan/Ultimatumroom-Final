import { notFound } from "next/navigation";
import ThemeScope from "@/components/layout/ThemeScope";
import ArticleHeader from "@/components/editorial/ArticleHeader";
import Bluf from "@/components/editorial/Bluf";
import Prose from "@/components/editorial/Prose";
import QuoteClipper from "@/components/editorial/QuoteClipper";
import RelatedCluster from "@/components/editorial/RelatedCluster";
import ReadingProgress from "@/components/editorial/ReadingProgress";
import ReactionPills from "@/components/editorial/ReactionPills";
import StructuredData from "@/components/seo/StructuredData";
import { readMins } from "@/components/editorial/PostCard";
import { getPost, siblings, reactionCounts, type BlogMeta } from "@/lib/posts";
import { postMetadata } from "@/lib/meta";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/blogs/[slug]">) {
  return postMetadata(await getPost("blogs", (await params).slug));
}

export default async function BlogPost({ params }: PageProps<"/blogs/[slug]">) {
  const post = await getPost("blogs", (await params).slug);
  if (!post) notFound();
  const m = post.meta as BlogMeta;
  const [sibs, counts] = await Promise.all([siblings(post), reactionCounts(post.id)]);
  const url = `${siteUrl()}/blogs/${post.slug}`;
  return (
    <ThemeScope theme="blogs">
      <ReadingProgress target="#essay" />
      <StructuredData type="Article" data={{ title: post.title, description: post.excerpt, publishedAt: post.publishedAt, updatedAt: post.updatedAt, authorName: post.authorName, url }} />
      <article id="essay" className="wrap">
        <ArticleHeader post={post} kicker={`Culture · ${m.category}`} serif extra={<span className="hud">{readMins(post.body)} min read</span>} />
        <div className="article-grid" style={{ marginTop: 24 }}>
          <div>
            <Bluf items={post.bluf} />
            <Prose markdown={post.body} />
            <ReactionPills postId={post.id} initial={counts} />
            <div className="cell card-pad row" style={{ marginBottom: 32 }}>
              <span className="brand-mark" style={{ width: 44, height: 44 }}>UR</span>
              <div><div className="hud">Written by</div><strong>{post.authorName}</strong><div className="dim" style={{ fontSize: 14 }}>Essays and commentary from the UltimatumRoom desk.</div></div>
            </div>
            <RelatedCluster post={post} siblings={sibs} />
          </div>
          <aside className="hud" style={{ position: "sticky", top: 84, lineHeight: 2 }}>
            <div>{m.category}</div>
            {post.tags.length > 0 && <div>{post.tags.join(" · ")}</div>}
          </aside>
        </div>
        <div style={{ height: 64 }} />
      </article>
      <QuoteClipper title={post.title} url={url} />
    </ThemeScope>
  );
}
