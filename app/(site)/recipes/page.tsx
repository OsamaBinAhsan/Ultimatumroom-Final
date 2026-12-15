import type { Metadata } from "next";
import Link from "next/link";
import ThemeScope from "@/components/layout/ThemeScope";
import InkStamp from "@/components/fx/InkStamp";
import FilterGrid from "@/components/editorial/FilterGrid";
import { toCard } from "@/components/editorial/PostCard";
import { listPosts } from "@/lib/posts";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Recipes: Tested, Scalable, No Scrolling", description: "Kitchen-tested recipes with a jump-to-recipe button, 1x/2x/4x scaling and a checklist that remembers your place." };

export default async function RecipesHub() {
  const posts = await listPosts("recipes");
  return (
    <ThemeScope theme="recipes">
      <section className="asym" style={{ borderLeft: 0, borderRight: 0 }}>
        <div className="hero-pad">
          <p className="kicker">Culinary Studio</p>
          <h1 className="display display-l" style={{ margin: "14px 0" }}>Cook it tonight.<br />Skip the life story.</h1>
          <p className="dim" style={{ maxWidth: 520, fontSize: 18 }}>Every recipe opens with a jump button, scales 1x/2x/4x without maths, and lets you tick off steps as you go.</p>
          <Link href="#all" className="btn btn-solid" style={{ marginTop: 12 }}>Browse recipes</Link>
        </div>
        <div style={{ minHeight: 340, position: "relative" }}>
          <InkStamp word="TESTED" />
          <span className="hud" style={{ position: "absolute", left: 16, bottom: 12, pointerEvents: "none" }}>Click to stamp</span>
        </div>
      </section>
      <section id="all" className="section" style={{ borderTop: 0 }}>
        <div className="wrap">
          <div className="section-head"><h2 className="display display-m">All recipes</h2></div>
          <FilterGrid cards={posts.map(toCard)} layout="even" groups={[{ key: "time", label: "Total time", options: ["≤30 min", "≤60 min", "60+ min"] }, { key: "difficulty", label: "Difficulty", options: ["Easy", "Medium", "Hard"] }, { key: "meal", label: "Meal" }]} empty="No recipes match. Try fewer filters." />
        </div>
      </section>
    </ThemeScope>
  );
}
