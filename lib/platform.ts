import { query, queryOne, execute, withTx, AppError, Params } from "./db";
import type { Tx } from "./db";

/* ---------------- platform_settings kill-switches (doc §10.2) ---------------- */

export type SettingKey = "ECONOMY_FREEZE" | "MAINTENANCE_MODE";

export async function getSettings(): Promise<Record<string, string>> {
  const rows = await query<{ setting_key: string; setting_value: string }>(
    "SELECT setting_key, setting_value FROM platform_settings",
  );
  return Object.fromEntries(rows.map((r) => [r.setting_key, r.setting_value]));
}

export async function flag(key: SettingKey) {
  const row = await queryOne<{ setting_value: string }>(
    "SELECT setting_value FROM platform_settings WHERE setting_key = @key",
    { key },
  );
  return row?.setting_value === "true";
}

/** Throws if the economy is frozen or the site is in maintenance. Call before any wallet mutation. */
export async function assertEconomyOpen() {
  if ((await flag("ECONOMY_FREEZE")) || (await flag("MAINTENANCE_MODE"))) {
    throw new AppError("The coin economy is paused for maintenance. Please try again later.", 503);
  }
}

export async function setSetting(key: SettingKey, value: string) {
  await query(
    `INSERT INTO platform_settings (setting_key, setting_value) VALUES (@key, @value)
     ON DUPLICATE KEY UPDATE setting_value = @value, updated_at = UTC_TIMESTAMP(3)`,
    { key, value },
  );
}

/* ---------------- fixed-window rate limiting (works across instances) ---------------- */

export async function rateLimit(bucket: string, limit: number, windowSeconds: number) {
  const params = { bucket: bucket.slice(0, 200), win: windowSeconds };
  // The upsert locks the bucket row until commit, so the read after it sees this request's own hit.
  // `hits` is assigned before `window_start`, so both CASEs compare against the old window start.
  const row = await withTx(async (tx) => {
    await query(
      `INSERT INTO rate_limits (bucket, window_start, hits) VALUES (@bucket, UTC_TIMESTAMP(3), 1)
       ON DUPLICATE KEY UPDATE
         hits = CASE WHEN TIMESTAMPDIFF(SECOND, window_start, UTC_TIMESTAMP(3)) >= @win THEN 1 ELSE hits + 1 END,
         window_start = CASE WHEN TIMESTAMPDIFF(SECOND, window_start, UTC_TIMESTAMP(3)) >= @win THEN UTC_TIMESTAMP(3) ELSE window_start END`,
      params, tx,
    );
    return queryOne<{ hits: number }>(`SELECT hits FROM rate_limits WHERE bucket = @bucket`, params, tx);
  });
  if ((row?.hits ?? 0) > limit) throw new AppError("Too many requests. Slow down and try again shortly.", 429);
}

/* ---------------- ISO week identifiers & Sunday 23:59:59 UTC boundary ---------------- */

export function isoWeekId(d = new Date()): string {
  const date = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = date.getUTCDay() || 7; // Mon=1..Sun=7
  date.setUTCDate(date.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

/** The instant the current ISO week closes (Sunday 23:59:59.999 UTC). */
export function weekEndsAt(d = new Date()): Date {
  const day = d.getUTCDay() || 7;
  const end = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + (7 - day), 23, 59, 59, 999));
  return end;
}

export function previousWeekId(d = new Date()) {
  return isoWeekId(new Date(d.getTime() - 7 * 86400000));
}

/* ---------------- wallet ledger primitive ---------------- */

export const PAYOUT_TIERS: Record<number, number> = {
  1: 1000, 2: 600, 3: 400, 4: 250, 5: 200, 6: 150, 7: 100, 8: 75, 9: 50, 10: 25,
};

/** Max coins a single account can earn from gameplay per UTC day (anti-farming). */
export const DAILY_GAME_COIN_CAP = Number(process.env.DAILY_GAME_COIN_CAP || 600);

/**
 * Credits (or debits) a wallet inside an open transaction and appends the ledger row.
 * Row-locks the wallet. Returns the new balance. Throws on insufficient funds.
 */
export async function moveCoins(
  tx: Tx,
  p: { playerId: string; delta: number; type: string; referenceId?: string | null; idempotencyKey?: string | null },
): Promise<number> {
  const params: Params = {
    playerId: p.playerId,
    delta: p.delta,
    type: p.type,
    ref: p.referenceId ?? null,
    idem: p.idempotencyKey ?? null,
    earned: p.delta > 0 ? p.delta : 0,
  };
  // The UPDATE takes the wallet's row lock; the balance read after it is this transaction's own write.
  const moved = await execute(
    `UPDATE wallets
        SET coin_balance = coin_balance + @delta,
            lifetime_earned = lifetime_earned + @earned,
            last_updated = UTC_TIMESTAMP(3)
      WHERE player_id = @playerId AND coin_balance + @delta >= 0`,
    params,
    tx,
  );
  const row = moved.affectedRows === 0 ? null
    : await queryOne<{ coin_balance: number }>(`SELECT coin_balance FROM wallets WHERE player_id = @playerId`, params, tx);
  if (!row) throw new AppError(p.delta < 0 ? "Insufficient coin balance." : "Wallet not found.", 400);
  await query(
    `INSERT INTO economy_transactions (player_id, transaction_type, amount_delta, balance_after, reference_id, idempotency_key)
     VALUES (@playerId, @type, @delta, @balance, @ref, @idem)`,
    { ...params, balance: row.coin_balance },
    tx,
  );
  return row.coin_balance;
}

export async function coinsEarnedToday(tx: Tx, playerId: string) {
  const row = await queryOne<{ total: number | null }>(
    `SELECT SUM(amount_delta) AS total FROM economy_transactions
      WHERE player_id = @playerId AND transaction_type IN ('GAME_REWARD','AD_BONUS')
        AND created_at >= UTC_DATE()`,
    { playerId },
    tx,
  );
  return Number(row?.total ?? 0);
}

export async function audit(actorId: string, action: string, detail: unknown) {
  await query(
    "INSERT INTO admin_audit_log (actor_id, action, detail_json) VALUES (@a, @b, @c)",
    { a: actorId, b: action, c: JSON.stringify(detail ?? null) },
  );
}
