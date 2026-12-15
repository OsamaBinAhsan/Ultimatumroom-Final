import { notFound } from "next/navigation";
import ThemeScope from "@/components/layout/ThemeScope";
import ArticleHeader from "@/components/editorial/ArticleHeader";
import Bluf from "@/components/editorial/Bluf";
import Prose from "@/components/editorial/Prose";
import QuoteClipper from "@/components/editorial/QuoteClipper";
import RelatedCluster from "@/components/editorial/RelatedCluster";
import StructuredData from "@/components/seo/StructuredData";
import SpecComparator from "@/components/reviews/SpecComparator";
import { StickyScorecard, FtcDisclosure, ProsCons, BuyBox, Stars } from "@/components/reviews/ReviewParts";
import { getPost, siblings, type ReviewMeta } from "@/lib/posts";
import { postMetadata } from "@/lib/meta";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/reviews/[slug]">) {
  return postMetadata(await getPost("reviews", (await params).slug));
}

export default async function ReviewPage({ params }: PageProps<"/reviews/[slug]">) {
  const post = await getPost("reviews", (await params).slug);
  if (!post) notFound();
  const m = post.meta as ReviewMeta;
  const sibs = await siblings(post);
  const url = `${siteUrl()}/reviews/${post.slug}`;
  return (
    <ThemeScope theme="reviews">
      <StructuredData type="Review" data={{ title: post.title, productName: m.productName, category: m.category, ratingValue: m.rating, verdict: m.verdict, pros: m.pros, cons: m.cons, authorName: post.authorName, publishedAt: post.publishedAt }} />
      <StickyScorecard meta={m} />
      <article className="wrap">
        <ArticleHeader post={post} kicker={`Review · ${m.category}`} extra={m.buyBox.sponsored ? <span className="badge" style={{ color: "var(--accent)" }}>Sponsored</span> : <span className="badge" style={{ color: "var(--good)" }}>Tested & verified</span>} />
        <FtcDisclosure sponsored={m.buyBox.sponsored} />
        <div className="article-grid" style={{ marginTop: 32 }}>
          <div>
            <Bluf items={post.bluf} />
            <SpecComparator product={m.productName} baseline={m.baselineName} specs={m.specs} />
            <ProsCons pros={m.pros} cons={m.cons} />
            <Prose markdown={post.body} />
            <section id="verdict" className="cell card-pad" style={{ margin: "40px 0", borderColor: "var(--accent)" }}>
              <span className="kicker">Verdict</span>
              <div className="row" style={{ margin: "8px 0" }}><span className="display" style={{ fontSize: 56, color: "var(--accent)" }}>{m.rating.toFixed(1)}</span><Stars value={m.rating} /></div>
              <p style={{ fontSize: 18, margin: 0 }}>{m.verdict}</p>
            </section>
            <RelatedCluster post={post} siblings={sibs} />
          </div>
          <div style={{ position: "sticky", top: 132 }}><BuyBox meta={m} /></div>
        </div>
        <div style={{ height: 64 }} />
      </article>
      <QuoteClipper title={post.title} url={url} />
    </ThemeScope>
  );
}
