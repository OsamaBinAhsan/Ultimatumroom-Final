import { query, queryOne, withTx, AppError, ISOLATION } from "./db";
import { isoWeekId, moveCoins, PAYOUT_TIERS, flag } from "./platform";
import { GAMES } from "./games/registry";
import { weeklyBoard } from "./arcade";

const WEEK_RE = /^\d{4}-W\d{2}$/;

/**
 * Weekly Top-10 payout (doc §7.3) with fixes: only a finished week can be paid,
 * each player's best score counts once, each (week, game) is paid at most once
 * (unique constraints + idempotency keys make retries and double-clicks safe),
 * and boards are week-keyed so nothing is truncated: history stays auditable.
 */
export async function processWeeklyPayouts(week: string, processedBy: string) {
  if (!WEEK_RE.test(week)) throw new AppError("Week must look like 2026-W50.");
  if (week >= isoWeekId()) throw new AppError("That week hasn't finished yet. Payouts run after Sunday 23:59:59 UTC.", 409);
  if (await flag("ECONOMY_FREEZE")) throw new AppError("Economy is frozen. Unfreeze it in Settings first.", 503);

  const summary: { game: string; winners: number; coins: number; skipped?: string }[] = [];
  for (const game of GAMES) {
    const already = await queryOne(`SELECT 1 AS x FROM leaderboard_payout_logs WHERE week_identifier = @week AND game_id = @gameId LIMIT 1`, { week, gameId: game.id });
    if (already) { summary.push({ game: game.title, winners: 0, coins: 0, skipped: "already paid" }); continue; }
    const top = await weeklyBoard(game.id, 10, week);
    if (top.length === 0) { summary.push({ game: game.title, winners: 0, coins: 0, skipped: "no scores" }); continue; }

    const coins = await withTx(async (tx) => {
      let total = 0;
      for (const row of top) {
        const reward = PAYOUT_TIERS[row.rank] ?? 0;
        await query(
          `INSERT INTO leaderboard_payout_logs (week_identifier, game_id, user_id, rank_position, score, coins_awarded, processed_by)
           VALUES (@week, @gameId, @userId, @rank, @score, @reward, @by)`,
          { week, gameId: game.id, userId: row.userId, rank: row.rank, score: row.score, reward, by: processedBy.slice(0, 64) },
          tx,
        );
        if (reward > 0) {
          await moveCoins(tx, { playerId: row.userId, delta: reward, type: "TOURNAMENT_PAYOUT", referenceId: `${week}:${game.slug}`, idempotencyKey: `payout:${week}:${game.id}:${row.rank}` });
          total += reward;
        }
      }
      return total;
    }, ISOLATION.SERIALIZABLE);
    summary.push({ game: game.title, winners: top.length, coins });
  }
  return { week, summary };
}

export async function payoutHistory(limit = 100) {
  return query<{ week_identifier: string; game_id: string; username: string; rank_position: number; score: number; coins_awarded: number; processed_by: string; created_at: Date }>(
    `SELECT l.week_identifier, l.game_id, p.username, l.rank_position, l.score, l.coins_awarded, l.processed_by, l.created_at
       FROM leaderboard_payout_logs l JOIN user_profiles p ON p.id = l.user_id
      ORDER BY l.created_at DESC, l.game_id, l.rank_position
      LIMIT @limit`,
    { limit: Math.max(1, Math.floor(limit)) },
  );
}
