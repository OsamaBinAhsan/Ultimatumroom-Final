import { marked } from "marked";
import sanitizeHtml from "sanitize-html";
import { query, queryOne } from "./db";

export const VERTICALS = ["reviews", "fashion", "recipes", "news", "blogs"] as const;
export type Vertical = (typeof VERTICALS)[number];
export const REACTIONS = ["insightful", "fire", "bookmark", "disagree"] as const;

/* -------------------- vertical meta shapes (stored in vertical_meta_json) -------------------- */

export interface ReviewMeta {
  productName: string; category: string; rating: number; testedDays: number; verdict: string;
  pros: string[]; cons: string[]; baselineName: string;
  specs: { label: string; ours: number; theirs: number; unit: string; higherIsBetter: boolean }[];
  buyBox: { retailer: string; priceLabel: string; affiliateUrl: string; promoCode?: string; sponsored: boolean };
}
export interface FashionMeta {
  category: "Wardrobe Essentials" | "Fragrance Chemistry" | "Performance & Care" | "Raw Materials";
  season: string; pillar?: boolean; leadMagnet?: string;
  styleGrid: { name: string; brand: string; note: string; priceLabel: string; url: string; swatch: string }[];
  scentPyramid?: { top: ScentNote[]; heart: ScentNote[]; base: ScentNote[] };
}
export interface ScentNote { note: string; molecule: string; descriptor: string }
export interface RecipeMeta {
  prepMinutes: number; cookMinutes: number; servings: number; calories: number;
  difficulty: "Easy" | "Medium" | "Hard"; mealType: string;
  ingredients: { qty: number; unit: string; item: string }[];
  steps: string[];
  nutrition?: { protein: number; carbs: number; fat: number };
}
export interface NewsMeta { breaking: boolean; sourceName: string; sourceUrl: string; dateline: string; pollQuestion: string }
export interface BlogMeta { category: string }

export type AnyMeta = ReviewMeta | FashionMeta | RecipeMeta | NewsMeta | BlogMeta;

export interface Post<M = AnyMeta> {
  id: string; vertical: Vertical; slug: string; title: string; excerpt: string;
  bluf: string[]; body: string; meta: M; cover: string | null;
  authorName: string; status: "DRAFT" | "SCHEDULED" | "PUBLISHED";
  scheduledFor: Date | null; publishedAt: Date | null; updatedAt: Date; tags: string[];
}

interface Row {
  id: string; vertical: Vertical; slug: string; title: string; excerpt: string | null; bluf_summary_json: string | null;
  body_markdown: string; vertical_meta_json: string | null; cover_image_url: string | null; author_name: string;
  status: Post["status"]; scheduled_for: Date | null; published_at: Date | null; updated_at: Date; tags: string | null;
}

const SELECT = `SELECT p.id, p.vertical, p.slug, p.title, p.excerpt, p.bluf_summary_json, p.body_markdown, p.vertical_meta_json,
  p.cover_image_url, a.username AS author_name, p.status, p.scheduled_for,
  COALESCE(p.published_at, p.scheduled_for) AS published_at, p.updated_at,
  (SELECT STRING_AGG(t.display_name, '|') FROM dbo.post_tag_relations r JOIN dbo.content_tags t ON t.id = r.tag_id WHERE r.post_id = p.id) AS tags
  FROM dbo.posts p JOIN dbo.user_profiles a ON a.id = p.author_id`;

/** Live = published, or scheduled and its time has come (no premature publishing). */
export const LIVE = `(p.status = 'PUBLISHED' OR (p.status = 'SCHEDULED' AND p.scheduled_for <= GETUTCDATE()))`;

function parse<T>(json: string | null, fallback: T): T {
  if (!json) return fallback;
  try { return JSON.parse(json) as T; } catch { return fallback; }
}

function toPost(r: Row): Post {
  return {
    id: r.id, vertical: r.vertical, slug: r.slug, title: r.title, excerpt: r.excerpt ?? "",
    bluf: parse<string[]>(r.bluf_summary_json, []), body: r.body_markdown, meta: parse<AnyMeta>(r.vertical_meta_json, {} as AnyMeta),
    cover: r.cover_image_url, authorName: r.author_name, status: r.status, scheduledFor: r.scheduled_for,
    publishedAt: r.published_at, updatedAt: r.updated_at, tags: r.tags ? r.tags.split("|") : [],
  };
}

export async function listPosts(vertical: Vertical, limit = 50): Promise<Post[]> {
  const rows = await query<Row>(`${SELECT} WHERE p.vertical = @vertical AND ${LIVE} ORDER BY COALESCE(p.published_at, p.scheduled_for) DESC OFFSET 0 ROWS FETCH NEXT @limit ROWS ONLY`, { vertical, limit });
  return rows.map(toPost);
}

export async function latestAcross(limit = 12): Promise<Post[]> {
  const rows = await query<Row>(`${SELECT} WHERE ${LIVE} ORDER BY COALESCE(p.published_at, p.scheduled_for) DESC OFFSET 0 ROWS FETCH NEXT @limit ROWS ONLY`, { limit });
  return rows.map(toPost);
}

export async function getPost(vertical: Vertical, slug: string): Promise<Post | null> {
  const row = await queryOne<Row>(`${SELECT} WHERE p.vertical = @vertical AND p.slug = @slug AND ${LIVE}`, { vertical, slug });
  return row ? toPost(row) : null;
}

export async function getPostForAdmin(id: string): Promise<Post | null> {
  const row = await queryOne<Row>(`${SELECT} WHERE p.id = @id`, { id });
  return row ? toPost(row) : null;
}

export async function listAllForAdmin(vertical?: Vertical): Promise<Post[]> {
  const rows = await query<Row>(`${SELECT} ${vertical ? "WHERE p.vertical = @vertical" : ""} ORDER BY p.updated_at DESC`, vertical ? { vertical } : {});
  return rows.map(toPost);
}

export async function siblings(post: Post, limit = 3): Promise<Post[]> {
  const rows = await query<Row>(`${SELECT} WHERE p.vertical = @vertical AND p.id <> @id AND ${LIVE} ORDER BY COALESCE(p.published_at, p.scheduled_for) DESC OFFSET 0 ROWS FETCH NEXT @limit ROWS ONLY`, { vertical: post.vertical, id: post.id, limit });
  return rows.map(toPost);
}

export async function allLiveSlugs() {
  return query<{ vertical: Vertical; slug: string; updated_at: Date }>(`SELECT p.vertical, p.slug, p.updated_at FROM dbo.posts p WHERE ${LIVE}`);
}

export async function pollTotals(postId: string) {
  const rows = await query<{ choice: string; n: number }>(`SELECT choice, COUNT(*) AS n FROM dbo.poll_votes WHERE post_id = @postId GROUP BY choice`, { postId });
  return { agree: rows.find((r) => r.choice === "AGREE")?.n ?? 0, disagree: rows.find((r) => r.choice === "DISAGREE")?.n ?? 0 };
}

export async function reactionCounts(postId: string): Promise<Record<string, number>> {
  const rows = await query<{ reaction: string; n: number }>(`SELECT reaction, COUNT(*) AS n FROM dbo.post_reactions WHERE post_id = @postId GROUP BY reaction`, { postId });
  return Object.fromEntries(rows.map((r) => [r.reaction, r.n]));
}

/* -------------------- markdown -------------------- */

/** Renders editor Markdown to sanitised HTML (editors are trusted, but not with script). */
export function renderMarkdown(md: string): string {
  const raw = marked.parse(md, { async: false, gfm: true }) as string;
  return sanitizeHtml(raw, {
    allowedTags: ["h2", "h3", "h4", "p", "a", "ul", "ol", "li", "strong", "em", "blockquote", "code", "pre", "hr", "br", "table", "thead", "tbody", "tr", "th", "td", "img", "figure", "figcaption"],
    allowedAttributes: { a: ["href", "title", "rel", "target"], img: ["src", "alt", "width", "height", "loading"], th: ["align"], td: ["align"] },
    allowedSchemes: ["https", "http", "mailto"],
    transformTags: {
      a: (tagName, attribs) => {
        const external = /^https?:\/\//.test(attribs.href || "");
        return { tagName, attribs: external ? { ...attribs, rel: "noopener nofollow", target: "_blank" } : attribs };
      },
      img: (tagName, attribs) => ({ tagName, attribs: { ...attribs, loading: "lazy" } }),
    },
  });
}

export function readingMinutes(md: string) {
  return Math.max(1, Math.round(md.split(/\s+/).length / 230));
}

export function slugify(s: string) {
  return s.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-").slice(0, 180);
}
