import Link from "next/link";
import type { Post, ReviewMeta, RecipeMeta, NewsMeta, FashionMeta, BlogMeta } from "@/lib/posts";
import { VERTICAL_LABEL, fmtDate } from "@/lib/site";

export interface CardData {
  id: string; href: string; vertical: string; kicker: string; title: string; excerpt: string; date: string; meta: string;
  facets: Record<string, string>;
}

export function readMins(md: string) {
  return Math.max(1, Math.round(md.split(/\s+/).filter(Boolean).length / 230));
}

/** Server-side: turns a post into plain, serialisable card data (safe for client filters). */
export function toCard(p: Post): CardData {
  let meta = `${readMins(p.body)} min read`;
  const facets: Record<string, string> = { section: VERTICAL_LABEL[p.vertical] };
  if (p.vertical === "reviews") {
    const m = p.meta as ReviewMeta;
    meta = `${m.rating.toFixed(1)} / 5 · Tested ${m.testedDays} days`;
    facets.category = m.category; facets.stars = String(Math.floor(m.rating));
  } else if (p.vertical === "recipes") {
    const m = p.meta as RecipeMeta;
    const total = m.prepMinutes + m.cookMinutes;
    meta = `${total} min · ${m.calories} kcal · ${m.difficulty}`;
    facets.time = total <= 30 ? "≤30 min" : total <= 60 ? "≤60 min" : "60+ min"; facets.difficulty = m.difficulty; facets.meal = m.mealType;
  } else if (p.vertical === "news") {
    const m = p.meta as NewsMeta;
    meta = m.breaking ? "Breaking" : m.sourceName;
  } else if (p.vertical === "fashion") {
    const m = p.meta as FashionMeta;
    facets.category = m.category; facets.season = m.season;
  } else if (p.vertical === "blogs") {
    facets.category = (p.meta as BlogMeta).category;
  }
  return { id: p.id, href: `/${p.vertical}/${p.slug}`, vertical: p.vertical, kicker: VERTICAL_LABEL[p.vertical], title: p.title, excerpt: p.excerpt, date: fmtDate(p.publishedAt), meta, facets };
}

export default function PostCard({ card, big = false }: { card: CardData; big?: boolean }) {
  return (
    <Link href={card.href} className="card-link card-pad post-card">
      <div className="row between" style={{ marginBottom: 14 }}>
        <span className="kicker">{card.kicker}</span>
        <span className="hud">{card.date}</span>
      </div>
      <h3 className={big ? "display display-m" : ""} style={big ? {} : { fontSize: 20, lineHeight: 1.2, margin: 0, letterSpacing: "-0.01em" }}>{card.title}</h3>
      <p className="dim" style={{ margin: "10px 0 14px", fontSize: 15 }}>{card.excerpt}</p>
      <span className="hud">{card.meta}</span>
    </Link>
  );
}
