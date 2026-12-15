import { route, jsonBody, str } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { randomUUID } from "node:crypto";
import { withTx, query, queryOne, execute, AppError, isUniqueViolation } from "@/lib/db";
import { VERTICALS, Vertical, slugify } from "@/lib/posts";
import { validateMeta } from "@/lib/content-validate";
import { audit } from "@/lib/platform";
import { revalidatePath } from "next/cache";

function parseForm(body: Record<string, unknown>) {
  const vertical = str(body.vertical, "Vertical", { max: 20 }) as Vertical;
  if (!VERTICALS.includes(vertical)) throw new AppError("Unknown vertical.");
  const title = str(body.title, "Title", { min: 3, max: 255 });
  const slug = slugify(typeof body.slug === "string" && body.slug.trim() ? body.slug : title);
  if (!slug) throw new AppError("Slug is required.");
  const excerpt = str(body.excerpt, "Excerpt / meta description", { min: 20, max: 300 });
  const bluf = Array.isArray(body.bluf) ? body.bluf.map((b) => (typeof b === "string" ? b.trim() : "")).filter(Boolean) : [];
  if (bluf.length !== 3) throw new AppError("The BLUF summary needs exactly 3 bullets.");
  if (bluf.some((b) => b.length > 240)) throw new AppError("Keep each BLUF bullet under 240 characters.");
  const bodyMd = str(body.body, "Body", { min: 1, max: 200_000 });
  const cover = typeof body.cover === "string" && body.cover.trim() ? body.cover.trim() : null;
  if (cover && !/^(https:\/\/|\/)[^\s]*$/.test(cover)) throw new AppError("Cover image must be an https:// link or a /path.");
  const status = str(body.status, "Status", { max: 20 });
  if (!["DRAFT", "SCHEDULED", "PUBLISHED"].includes(status)) throw new AppError("Unknown status.");
  let scheduledFor: Date | null = null;
  if (status === "SCHEDULED") {
    scheduledFor = new Date(str(body.scheduledFor, "Scheduled time (UTC)", { max: 40 }));
    if (Number.isNaN(scheduledFor.getTime())) throw new AppError("Scheduled time is not a valid date.");
    if (scheduledFor.getTime() < Date.now() + 60_000) throw new AppError("Scheduled time must be in the future (UTC). Use Publish now instead.");
  }
  const tags = (Array.isArray(body.tags) ? body.tags : []).map((t) => String(t).trim()).filter(Boolean).slice(0, 12);
  const meta = validateMeta(vertical, body.meta);
  return { vertical, title, slug, excerpt, bluf, bodyMd, cover, status, scheduledFor, tags, meta };
}

async function saveTags(tx: Parameters<Parameters<typeof withTx>[0]>[0], postId: string, tags: string[], vertical: string) {
  await query(`DELETE FROM post_tag_relations WHERE post_id = @postId`, { postId }, tx);
  for (const name of tags) {
    const tagSlug = slugify(name).slice(0, 100);
    if (!tagSlug) continue;
    // create the tag if it is new (an existing tag keeps its name), then link it
    await query(
      `INSERT INTO content_tags (tag_slug, display_name, category_scope) VALUES (@tagSlug, @name, @vertical)
       ON DUPLICATE KEY UPDATE tag_slug = tag_slug`,
      { tagSlug, name: name.slice(0, 100), vertical }, tx,
    );
    const tag = await queryOne<{ id: number }>(`SELECT id FROM content_tags WHERE tag_slug = @tagSlug`, { tagSlug }, tx);
    if (tag) await query(`INSERT IGNORE INTO post_tag_relations (post_id, tag_id) VALUES (@postId, @tagId)`, { postId, tagId: tag.id }, tx);
  }
}

function revalidate(vertical: string, slug: string) {
  try { revalidatePath(`/${vertical}`); revalidatePath(`/${vertical}/${slug}`); revalidatePath("/"); } catch { /* not cached */ }
}

export const POST = route(async (req) => {
  const user = await requireRole("EDITOR", "SUPER_ADMIN");
  const f = parseForm(await jsonBody(req, 400_000));
  try {
    const id = await withTx(async (tx) => {
      const postId = randomUUID();
      await query(
        `INSERT INTO posts (id, vertical, slug, title, excerpt, bluf_summary_json, body_markdown, vertical_meta_json, cover_image_url, author_id, status, scheduled_for, published_at)
         VALUES (@id, @vertical, @slug, @title, @excerpt, @bluf, @body, @meta, @cover, @author, @status, @scheduledFor, CASE WHEN @status = 'PUBLISHED' THEN UTC_TIMESTAMP(3) ELSE NULL END)`,
        { id: postId, vertical: f.vertical, slug: f.slug, title: f.title, excerpt: f.excerpt, bluf: JSON.stringify(f.bluf), body: f.bodyMd, meta: JSON.stringify(f.meta), cover: f.cover, author: user.id, status: f.status, scheduledFor: f.scheduledFor },
        tx,
      );
      await saveTags(tx, postId, f.tags, f.vertical);
      return postId;
    });
    revalidate(f.vertical, f.slug);
    return { ok: true, id, slug: f.slug };
  } catch (err) {
    if (isUniqueViolation(err)) throw new AppError("That slug is already used. Pick another.", 409);
    throw err;
  }
});

export const PUT = route(async (req) => {
  await requireRole("EDITOR", "SUPER_ADMIN");
  const body = await jsonBody(req, 400_000);
  const id = str(body.id, "id", { max: 64 });
  const f = parseForm(body);
  try {
    await withTx(async (tx) => {
      const updated = await execute(
        `UPDATE posts SET vertical = @vertical, slug = @slug, title = @title, excerpt = @excerpt, bluf_summary_json = @bluf, body_markdown = @body,
                vertical_meta_json = @meta, cover_image_url = @cover, status = @status, scheduled_for = @scheduledFor,
                published_at = CASE WHEN @status = 'PUBLISHED' THEN COALESCE(published_at, UTC_TIMESTAMP(3)) WHEN @status = 'SCHEDULED' THEN NULL ELSE published_at END,
                updated_at = UTC_TIMESTAMP(3)
          WHERE id = @id`,
        { id, vertical: f.vertical, slug: f.slug, title: f.title, excerpt: f.excerpt, bluf: JSON.stringify(f.bluf), body: f.bodyMd, meta: JSON.stringify(f.meta), cover: f.cover, status: f.status, scheduledFor: f.scheduledFor },
        tx,
      );
      if (updated.affectedRows === 0) throw new AppError("Post not found.", 404);
      await saveTags(tx, id, f.tags, f.vertical);
    });
    revalidate(f.vertical, f.slug);
    return { ok: true, id, slug: f.slug };
  } catch (err) {
    if (isUniqueViolation(err)) throw new AppError("That slug is already used. Pick another.", 409);
    throw err;
  }
});

export const DELETE = route(async (req) => {
  const user = await requireRole("SUPER_ADMIN");
  const id = str(new URL(req.url).searchParams.get("id"), "id", { max: 64 });
  const row = await withTx(async (tx) => {
    const found = await queryOne<{ title: string }>(`SELECT title FROM posts WHERE id = @id FOR UPDATE`, { id }, tx);
    if (found) await query(`DELETE FROM posts WHERE id = @id`, { id }, tx);
    return found;
  });
  if (!row) throw new AppError("Post not found.", 404);
  await audit(user.id, "POST_DELETE", { id, title: row.title });
  return { ok: true };
});
