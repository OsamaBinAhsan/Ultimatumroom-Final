import { queryOne } from "./db";
import { LIVE } from "./posts";

/** Live first-party platform metrics for the media kit (all counted straight from the database). */
export async function platformStats() {
  const row = await queryOne<{ players: number; runs7: number; runsAll: number; posts: number; subs: number; payouts: number }>(
    `SELECT
       (SELECT COUNT(*) FROM dbo.user_profiles WHERE is_guest = 0) AS players,
       (SELECT COUNT(*) FROM dbo.game_runs WHERE status = 'SCORED' AND started_at >= DATEADD(DAY, -7, GETUTCDATE())) AS runs7,
       (SELECT COUNT(*) FROM dbo.game_runs WHERE status = 'SCORED') AS runsAll,
       (SELECT COUNT(*) FROM dbo.posts p WHERE ${LIVE}) AS posts,
       (SELECT COUNT(*) FROM dbo.lead_subscribers WHERE unsubscribed_at IS NULL) AS subs,
       (SELECT ISNULL(SUM(coins_awarded), 0) FROM dbo.leaderboard_payout_logs) AS payouts`,
  );
  return row ?? { players: 0, runs7: 0, runsAll: 0, posts: 0, subs: 0, payouts: 0 };
}
