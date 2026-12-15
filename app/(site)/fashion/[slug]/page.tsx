import { notFound } from "next/navigation";
import ThemeScope from "@/components/layout/ThemeScope";
import ArticleHeader from "@/components/editorial/ArticleHeader";
import Bluf from "@/components/editorial/Bluf";
import Prose from "@/components/editorial/Prose";
import QuoteClipper from "@/components/editorial/QuoteClipper";
import RelatedCluster from "@/components/editorial/RelatedCluster";
import StructuredData from "@/components/seo/StructuredData";
import StyleGrid from "@/components/fashion/StyleGrid";
import ScentPyramid from "@/components/fashion/ScentPyramid";
import LeadMagnet from "@/components/fashion/LeadMagnet";
import { getPost, siblings, type FashionMeta } from "@/lib/posts";
import { postMetadata } from "@/lib/meta";
import { LEAD_MAGNETS } from "@/lib/leads";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/fashion/[slug]">) {
  return postMetadata(await getPost("fashion", (await params).slug));
}

/** Splits the article body roughly in half at a heading so the lead magnet sits mid-article. */
function splitBody(md: string): [string, string] {
  const parts = md.split(/\n(?=## )/);
  if (parts.length < 3) return [md, ""];
  const mid = Math.ceil(parts.length / 2);
  return [parts.slice(0, mid).join("\n"), parts.slice(mid).join("\n")];
}

export default async function FashionArticle({ params }: PageProps<"/fashion/[slug]">) {
  const post = await getPost("fashion", (await params).slug);
  if (!post) notFound();
  const m = post.meta as FashionMeta;
  const sibs = await siblings(post);
  const magnet = LEAD_MAGNETS.find((x) => x.slug === m.leadMagnet) ?? LEAD_MAGNETS[0];
  const [first, second] = splitBody(post.body);
  return (
    <ThemeScope theme="fashion">
      <StructuredData type="Article" data={{ title: post.title, description: post.excerpt, publishedAt: post.publishedAt, updatedAt: post.updatedAt, authorName: post.authorName, url: `${siteUrl()}/fashion/${post.slug}` }} />
      <article className="wrap">
        <ArticleHeader post={post} kicker={`Style Lab · ${m.category}`} serif extra={m.pillar ? <span className="badge">Pillar guide</span> : <span className="hud">{m.season}</span>} />
        <div className="article-grid" style={{ marginTop: 24 }}>
          <div>
            <Bluf items={post.bluf} />
            <StyleGrid items={m.styleGrid} />
            {m.scentPyramid && <ScentPyramid pyramid={m.scentPyramid} />}
            <Prose markdown={first} />
            <LeadMagnet slug={magnet.slug} title={magnet.title} pitch={magnet.pitch} />
            {second && <Prose markdown={second} />}
            <RelatedCluster post={post} siblings={sibs} />
          </div>
          <aside className="hud" style={{ position: "sticky", top: 84, lineHeight: 2 }}>
            <div>Category · {m.category}</div>
            <div>Season · {m.season}</div>
            {post.tags.length > 0 && <div>Tags · {post.tags.join(", ")}</div>}
          </aside>
        </div>
        <div style={{ height: 64 }} />
      </article>
      <QuoteClipper title={post.title} url={`${siteUrl()}/fashion/${post.slug}`} />
    </ThemeScope>
  );
}
