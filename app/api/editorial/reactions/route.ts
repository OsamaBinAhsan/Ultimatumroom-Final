import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { route, jsonBody, str, clientIp } from "@/lib/api";
import { query, queryOne, AppError, isUniqueViolation } from "@/lib/db";
import { rateLimit } from "@/lib/platform";
import { REACTIONS } from "@/lib/posts";


/** Reader reaction pills on /blogs/[slug]. One of each reaction per browser. */
export const POST = route(async (req) => {
  await rateLimit(`react:${clientIp(req)}`, 60, 600);
  const body = await jsonBody(req);
  const postId = str(body.postId, "postId", { max: 64 });
  const reaction = str(body.reaction, "reaction", { max: 20 });
  if (!(REACTIONS as readonly string[]).includes(reaction)) throw new AppError("Unknown reaction.");
  const post = await queryOne(`SELECT id FROM dbo.posts WHERE id = @postId AND status <> 'DRAFT'`, { postId });
  if (!post) throw new AppError("Post not found.", 404);
  const jar = await cookies();
  let key = jar.get("ur_reader")?.value;
  if (!key || !/^[0-9a-f-]{36}$/.test(key)) {
    key = randomUUID();
    jar.set("ur_reader", key, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 365 * 86400, secure: process.env.NODE_ENV === "production" });
  }
  try {
    await query(`INSERT INTO dbo.post_reactions (post_id, voter_key, reaction) VALUES (@postId, @key, @reaction)`, { postId, key, reaction });
  } catch (err) {
    if (!isUniqueViolation(err)) throw err;
  }
  const rows = await query<{ reaction: string; n: number }>(`SELECT reaction, COUNT(*) AS n FROM dbo.post_reactions WHERE post_id = @postId GROUP BY reaction`, { postId });
  return { ok: true, counts: Object.fromEntries(rows.map((r) => [r.reaction, r.n])) };
});
