import { randomInt, randomUUID } from "node:crypto";
import type { Transaction } from "mssql";
import { query, queryOne, withTx, AppError } from "./db";
import { isoWeekId, moveCoins, coinsEarnedToday, DAILY_GAME_COIN_CAP, flag } from "./platform";
import type { EquippedLoadout, ScoreSubmissionResponse } from "./types/arcade";
import type { GameMeta } from "./games/registry";
import type { GearMods } from "./games/sim/common";

/* ------------------------------------------------------------------ loadout */

interface InvRow { slot_type: string; metadata_json: string; game_id: string | null }

export async function getEquippedLoadout(userId: string | null, gameId?: string): Promise<EquippedLoadout> {
  if (!userId) return {};
  const rows = await query<InvRow>(
    `SELECT i.slot_type, s.metadata_json, s.game_id
       FROM dbo.player_inventory i JOIN dbo.shop_items s ON s.id = i.item_id
      WHERE i.player_id = @userId AND i.is_equipped = 1`,
    { userId },
  );
  const out: EquippedLoadout = {};
  for (const r of rows) {
    let meta: Record<string, unknown> = {};
    try { meta = JSON.parse(r.metadata_json); } catch { continue; }
    if (r.slot_type === "VISUAL_SKIN") {
      out.visualSkin = { assetKey: String(meta.assetKey ?? "default"), primaryColor: safeColor(meta.primaryColor, "#00f0ff"), accentColor: safeColor(meta.accentColor, "#ff0077") };
    } else if (r.slot_type === "ACTION_JUICE") {
      out.actionJuice = { particleColor: safeColor(meta.particleColor, "#00f0ff"), trailEffect: !!meta.trailEffect, shakeMultiplier: clamp(Number(meta.shakeMultiplier ?? 1), 0, 2) };
    } else if (r.slot_type === "GAME_GEAR") {
      // Gear only applies in the title it was made for.
      if (!gameId || !r.game_id || r.game_id === gameId) {
        out.gameGear = { modifierKey: String(meta.modifierKey ?? ""), numericValue: Number(meta.numericValue ?? 1) };
      }
    } else if (r.slot_type === "AUDIO_THEME") {
      const p = String(meta.proceduralPreset ?? "RETRO_8BIT");
      out.audioTheme = { proceduralPreset: (["RETRO_8BIT", "HIGH_TECH_CHIP", "SYNTHWAVE"].includes(p) ? p : "RETRO_8BIT") as "RETRO_8BIT" };
    }
  }
  return out;
}

export function gearMods(loadout: EquippedLoadout, game: GameMeta): GearMods {
  const g = loadout.gameGear;
  if (!g || !game.gearKeys.includes(g.modifierKey) || !Number.isFinite(g.numericValue)) return {};
  return { [g.modifierKey]: g.numericValue }; // each sim clamps to its own allowed range
}

function safeColor(v: unknown, fallback: string) {
  return typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v) ? v : fallback;
}
function clamp(n: number, lo: number, hi: number) {
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo;
}

/* ------------------------------------------------------------------ runs */

export async function startRun(userId: string, game: GameMeta, roomCode: string | null = null) {
  const loadout = await getEquippedLoadout(userId, game.id);
  const id = randomUUID();
  const seed = randomInt(1, 2 ** 31 - 1);
  await query(
    `INSERT INTO dbo.game_runs (id, game_id, user_id, seed, room_code, loadout_json) VALUES (@id, @gameId, @userId, @seed, @room, @loadout)`,
    { id, gameId: game.id, userId, seed, room: roomCode, loadout: JSON.stringify(gearMods(loadout, game)) },
  );
  return { runId: id, seed, loadout };
}

export async function loadRun(runId: string) {
  return queryOne<{ id: string; game_id: string; user_id: string; seed: number; status: string; loadout_json: string | null; started_at: Date; elapsed_ms: number }>(
    `SELECT id, game_id, user_id, seed, status, loadout_json, started_at,
            DATEDIFF_BIG(MILLISECOND, started_at, GETUTCDATE()) AS elapsed_ms
       FROM dbo.game_runs WHERE id = @runId`,
    { runId },
  );
}

export async function rejectRun(runId: string, reason: string) {
  await query(`UPDATE dbo.game_runs SET status = 'REJECTED', reject_reason = @reason, finished_at = GETUTCDATE() WHERE id = @runId AND status = 'STARTED'`, { runId, reason });
}

/**
 * Records a server-computed score: leaderboard row, coins (daily-capped,
 * idempotent per run) and XP. Used by both the solo replay verifier and the
 * realtime multiplayer server. The browser never supplies `score`.
 */
export async function settleScore(p: {
  runId: string;
  userId: string;
  game: GameMeta;
  score: number;
  metadata?: Record<string, unknown>;
  coinsOverride?: number;
  /**
   * Extra per-player reward limits (e.g. multiplayer daily match caps). Runs inside
   * the transaction after the wallet row is locked, so concurrent settles for the
   * same player see each other's committed rows. Return a reason to pay 0 coins.
   */
  rewardGate?: (tx: Transaction) => Promise<string | null>;
}): Promise<ScoreSubmissionResponse & { blockedReason?: string }> {
  const week = isoWeekId();
  const frozen = (await flag("ECONOMY_FREEZE")) || (await flag("MAINTENANCE_MODE"));

  const result = await withTx(async (tx) => {
    const claimed = await queryOne<{ id: string }>(
      `UPDATE dbo.game_runs SET status = 'SCORED', score = @score, finished_at = GETUTCDATE()
       OUTPUT INSERTED.id
       WHERE id = @runId AND user_id = @userId AND status = 'STARTED'`,
      { runId: p.runId, userId: p.userId, score: p.score },
      tx,
    );
    if (!claimed) throw new AppError("This run was already submitted.", 409);

    // Lock the player's wallet before any cap is read. Every coin-paying settle for
    // this player (any game, solo or multiplayer) queues here, so the daily-cap and
    // rewardGate reads below see earlier settles' committed coins instead of racing
    // them. Taken first so all settles acquire locks in the same order.
    const wallet = await queryOne<{ coin_balance: number }>(
      `SELECT coin_balance FROM dbo.wallets WITH (UPDLOCK, ROWLOCK) WHERE player_id = @userId`,
      { userId: p.userId },
      tx,
    );

    const prevBest = await queryOne<{ best: number | null }>(
      `SELECT MAX(score) AS best FROM dbo.leaderboards WITH (UPDLOCK) WHERE game_id = @gameId AND user_id = @userId AND week_identifier = @week`,
      { gameId: p.game.id, userId: p.userId, week },
      tx,
    );
    await query(
      `INSERT INTO dbo.leaderboards (game_id, user_id, score, metadata_json, week_identifier, run_id) VALUES (@gameId, @userId, @score, @meta, @week, @runId)`,
      { gameId: p.game.id, userId: p.userId, score: p.score, meta: p.metadata ? JSON.stringify(p.metadata) : null, week, runId: p.runId },
      tx,
    );

    let coins = 0;
    let capped = false;
    let balance: number;
    let blockedReason: string | undefined;
    const wanted = p.coinsOverride ?? p.game.coinsForScore(p.score);
    if (!frozen && wanted > 0 && p.rewardGate) blockedReason = (await p.rewardGate(tx)) ?? undefined;
    if (!frozen && wanted > 0 && !blockedReason) {
      const today = await coinsEarnedToday(tx, p.userId);
      coins = Math.max(0, Math.min(wanted, DAILY_GAME_COIN_CAP - today));
      capped = coins < wanted;
    }
    if (coins > 0) {
      balance = await moveCoins(tx, { playerId: p.userId, delta: coins, type: "GAME_REWARD", referenceId: p.game.id, idempotencyKey: `run:${p.runId}` });
      await query(`UPDATE dbo.game_runs SET coins_awarded = @coins WHERE id = @runId`, { coins, runId: p.runId }, tx);
    } else {
      balance = wallet?.coin_balance ?? 0;
    }
    await query(`UPDATE dbo.user_profiles SET xp_total = xp_total + 5, updated_at = GETUTCDATE() WHERE id = @userId`, { userId: p.userId }, tx);
    return { coins, capped, balance, blockedReason, isNewPersonalBest: prevBest?.best == null || p.score > prevBest.best };
  });

  const rank = await weeklyRank(p.game.id, p.userId, week);
  return {
    score: p.score,
    rankPosition: rank,
    isNewPersonalBest: result.isNewPersonalBest,
    coinsAwarded: result.coins,
    newCoinBalance: result.balance,
    capped: result.capped,
    savedToLeaderboard: true,
    ...(result.blockedReason ? { blockedReason: result.blockedReason } : {}),
  };
}

export async function weeklyRank(gameId: string, userId: string, week = isoWeekId()) {
  const row = await queryOne<{ rank_pos: number }>(
    `WITH best AS (SELECT user_id, MAX(score) AS score FROM dbo.leaderboards WHERE game_id = @gameId AND week_identifier = @week GROUP BY user_id)
     SELECT (SELECT COUNT(*) FROM best b2 WHERE b2.score > b.score) + 1 AS rank_pos FROM best b WHERE b.user_id = @userId`,
    { gameId, userId, week },
  );
  return row?.rank_pos ?? null;
}

export interface BoardRow { rank: number; userId: string; username: string; score: number; submittedAt: Date }

/** Weekly Top-N: each player's best score, ties broken by who got there first. */
export async function weeklyBoard(gameId: string, limit = 10, week = isoWeekId()): Promise<BoardRow[]> {
  const rows = await query<{ rank_pos: number; user_id: string; username: string; score: number; first_at: Date }>(
    `WITH best AS (
        SELECT l.user_id, MAX(l.score) AS score FROM dbo.leaderboards l
         WHERE l.game_id = @gameId AND l.week_identifier = @week GROUP BY l.user_id),
      firsts AS (
        SELECT b.user_id, b.score, MIN(l.submitted_at) AS first_at FROM best b
          JOIN dbo.leaderboards l ON l.user_id = b.user_id AND l.game_id = @gameId AND l.week_identifier = @week AND l.score = b.score
         GROUP BY b.user_id, b.score)
     SELECT TOP (@limit) ROW_NUMBER() OVER (ORDER BY f.score DESC, f.first_at ASC) AS rank_pos, f.user_id, p.username, f.score, f.first_at
       FROM firsts f JOIN dbo.user_profiles p ON p.id = f.user_id
      ORDER BY f.score DESC, f.first_at ASC`,
    { gameId, week, limit },
  );
  return rows.map((r) => ({ rank: Number(r.rank_pos), userId: r.user_id, username: r.username, score: r.score, submittedAt: r.first_at }));
}
