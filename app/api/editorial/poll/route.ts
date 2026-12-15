import { route, jsonBody, str } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { withTx, query, queryOne, AppError, isUniqueViolation } from "@/lib/db";
import { pollTotals } from "@/lib/posts";

/** Community sentiment vote on /news/[slug]. One vote per account; the first vote grants +10 XP. */
export const POST = route(async (req) => {
  const user = await requireUser();
  const body = await jsonBody(req);
  const postId = str(body.postId, "postId", { max: 64 });
  const choice = str(body.choice, "choice", { max: 10 });
  if (choice !== "AGREE" && choice !== "DISAGREE") throw new AppError("Pick agree or disagree.");
  const post = await queryOne(`SELECT id FROM dbo.posts WHERE id = @postId AND vertical = 'news' AND status <> 'DRAFT'`, { postId });
  if (!post) throw new AppError("Poll not found.", 404);
  let xpAwarded = 0;
  try {
    await withTx(async (tx) => {
      await query(`INSERT INTO dbo.poll_votes (post_id, user_id, choice) VALUES (@postId, @userId, @choice)`, { postId, userId: user.id, choice }, tx);
      await query(`UPDATE dbo.user_profiles SET xp_total = xp_total + 10, updated_at = GETUTCDATE() WHERE id = @userId`, { userId: user.id }, tx);
    });
    xpAwarded = 10;
  } catch (err) {
    if (!isUniqueViolation(err)) throw err;
    throw new AppError("You've already voted on this one.", 409);
  }
  return { ok: true, xpAwarded, totals: await pollTotals(postId) };
});
