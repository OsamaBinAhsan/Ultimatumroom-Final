import { queryOne } from "./db";
import { LIVE } from "./posts";

/** Live first-party platform metrics for the media kit (all counted straight from the database). */
export async function platformStats() {
  const row = await queryOne<{ players: number; runs7: number; runsAll: number; posts: number; subs: number; payouts: number }>(
    `SELECT
       (SELECT COUNT(*) FROM user_profiles WHERE is_guest = 0) AS players,
       (SELECT COUNT(*) FROM game_runs WHERE status = 'SCORED' AND started_at >= (UTC_TIMESTAMP(3) - INTERVAL 7 DAY)) AS runs7,
       (SELECT COUNT(*) FROM game_runs WHERE status = 'SCORED') AS runsAll,
       (SELECT COUNT(*) FROM posts p WHERE ${LIVE}) AS posts,
       (SELECT COUNT(*) FROM lead_subscribers WHERE unsubscribed_at IS NULL) AS subs,
       (SELECT COALESCE(SUM(coins_awarded), 0) FROM leaderboard_payout_logs) AS payouts`,
  );
  return row ?? { players: 0, runs7: 0, runsAll: 0, posts: 0, subs: 0, payouts: 0 };
}
