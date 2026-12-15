import { notFound } from "next/navigation";
import ThemeScope from "@/components/layout/ThemeScope";
import ArticleHeader from "@/components/editorial/ArticleHeader";
import Bluf from "@/components/editorial/Bluf";
import Prose from "@/components/editorial/Prose";
import RelatedCluster from "@/components/editorial/RelatedCluster";
import StructuredData from "@/components/seo/StructuredData";
import RecipeCard from "@/components/recipes/RecipeCard";
import { fmtQty } from "@/lib/qty";
import { getPost, siblings, type RecipeMeta } from "@/lib/posts";
import { postMetadata } from "@/lib/meta";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/recipes/[slug]">) {
  return postMetadata(await getPost("recipes", (await params).slug));
}

export default async function RecipePage({ params }: PageProps<"/recipes/[slug]">) {
  const post = await getPost("recipes", (await params).slug);
  if (!post) notFound();
  const m = post.meta as RecipeMeta;
  const sibs = await siblings(post);
  return (
    <ThemeScope theme="recipes">
      <StructuredData type="Recipe" data={{ title: post.title, description: post.excerpt, publishedAt: post.publishedAt, authorName: post.authorName, image: post.cover, prepMinutes: m.prepMinutes, cookMinutes: m.cookMinutes, servings: m.servings, calories: m.calories, mealType: m.mealType, nutrition: m.nutrition, ingredients: m.ingredients.map((i) => `${fmtQty(i.qty, i.unit)} ${i.item}`.trim()), steps: m.steps }} />
      <a href="#recipe" className="btn btn-solid jump-btn">↓ Jump to recipe</a>
      <article className="wrap">
        <ArticleHeader post={post} kicker={`Recipe · ${m.mealType} · ${m.difficulty}`} extra={<a href="#recipe" className="btn btn-sm">Jump to recipe</a>} />
        <div className="article-grid" style={{ marginTop: 24 }}>
          <div>
            <Bluf items={post.bluf} />
            <Prose markdown={post.body} />
            <RecipeCard slug={post.slug} meta={m} />
            <RelatedCluster post={post} siblings={sibs} />
          </div>
          <aside className="cell card-pad hud" style={{ position: "sticky", top: 84, lineHeight: 2 }}>
            <div>Total · {m.prepMinutes + m.cookMinutes} min</div>
            <div>Serves · {m.servings}</div>
            <div>Calories · {m.calories}</div>
            <div>Difficulty · {m.difficulty}</div>
            <a href="#recipe" className="btn btn-sm btn-solid" style={{ marginTop: 10 }}>Go to recipe card</a>
          </aside>
        </div>
        <div style={{ height: 64 }} />
      </article>
    </ThemeScope>
  );
}
