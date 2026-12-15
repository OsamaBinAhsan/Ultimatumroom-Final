import type { MetadataRoute } from "next";
import { allLiveSlugs } from "@/lib/posts";
import { GAMES } from "@/lib/games/registry";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const fixed = ["", "/arcade", "/leaderboards", "/shop", "/reviews", "/fashion", "/recipes", "/news", "/blogs", "/about", "/press", "/contact", "/privacy", "/terms"];
  let posts: Awaited<ReturnType<typeof allLiveSlugs>> = [];
  try { posts = await allLiveSlugs(); } catch { /* database unavailable: still serve the static part */ }
  return [
    ...fixed.map((p) => ({ url: `${base}${p}`, changeFrequency: "daily" as const, priority: p === "" ? 1 : 0.7 })),
    ...GAMES.map((g) => ({ url: `${base}/arcade/${g.slug}`, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...posts.map((p) => ({ url: `${base}/${p.vertical}/${p.slug}`, lastModified: p.updated_at, changeFrequency: "weekly" as const, priority: 0.6 })),
  ];
}
