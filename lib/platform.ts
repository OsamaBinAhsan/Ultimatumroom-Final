import { query, queryOne, AppError, Params } from "./db";
import type sql from "mssql";

/* ---------------- platform_settings kill-switches (doc §10.2) ---------------- */

export type SettingKey = "ECONOMY_FREEZE" | "MAINTENANCE_MODE";

export async function getSettings(): Promise<Record<string, string>> {
  const rows = await query<{ setting_key: string; setting_value: string }>(
    "SELECT setting_key, setting_value FROM dbo.platform_settings",
  );
  return Object.fromEntries(rows.map((r) => [r.setting_key, r.setting_value]));
}

export async function flag(key: SettingKey) {
  const row = await queryOne<{ setting_value: string }>(
    "SELECT setting_value FROM dbo.platform_settings WHERE setting_key = @key",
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
    `MERGE dbo.platform_settings AS t
     USING (SELECT @key AS setting_key) AS s ON t.setting_key = s.setting_key
     WHEN MATCHED THEN UPDATE SET setting_value = @value, updated_at = GETUTCDATE()
     WHEN NOT MATCHED THEN INSERT (setting_key, setting_value) VALUES (@key, @value);`,
    { key, value },
  );
}

/* ---------------- fixed-window rate limiting (works across instances) ---------------- */

export async function rateLimit(bucket: string, limit: number, windowSeconds: number) {
  const row = await queryOne<{ hits: number }>(
    `MERGE dbo.rate_limits WITH (HOLDLOCK) AS t
     USING (SELECT @bucket AS bucket) AS s ON t.bucket = s.bucket
     WHEN MATCHED THEN UPDATE SET
       hits = CASE WHEN DATEDIFF(SECOND, t.window_start, GETUTCDATE()) >= @win THEN 1 ELSE t.hits + 1 END,
       window_start = CASE WHEN DATEDIFF(SECOND, t.window_start, GETUTCDATE()) >= @win THEN GETUTCDATE() ELSE t.window_start END
     WHEN NOT MATCHED THEN INSERT (bucket, window_start, hits) VALUES (@bucket, GETUTCDATE(), 1)
     OUTPUT INSERTED.hits;`,
    { bucket: bucket.slice(0, 200), win: windowSeconds },
  );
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
  tx: sql.Transaction,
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
  const row = await queryOne<{ coin_balance: number }>(
    `UPDATE dbo.wallets WITH (UPDLOCK, ROWLOCK)
        SET coin_balance = coin_balance + @delta,
            lifetime_earned = lifetime_earned + @earned,
            last_updated = GETUTCDATE()
     OUTPUT INSERTED.coin_balance
      WHERE player_id = @playerId AND coin_balance + @delta >= 0;`,
    params,
    tx,
  );
  if (!row) throw new AppError(p.delta < 0 ? "Insufficient coin balance." : "Wallet not found.", 400);
  await query(
    `INSERT INTO dbo.economy_transactions (player_id, transaction_type, amount_delta, balance_after, reference_id, idempotency_key)
     VALUES (@playerId, @type, @delta, @balance, @ref, @idem);`,
    { ...params, balance: row.coin_balance },
    tx,
  );
  return row.coin_balance;
}

export async function coinsEarnedToday(tx: sql.Transaction, playerId: string) {
  const row = await queryOne<{ total: number | null }>(
    `SELECT SUM(amount_delta) AS total FROM dbo.economy_transactions
      WHERE player_id = @playerId AND transaction_type IN ('GAME_REWARD','AD_BONUS')
        AND created_at >= CAST(CAST(GETUTCDATE() AS DATE) AS DATETIME2)`,
    { playerId },
    tx,
  );
  return row?.total ?? 0;
}

export async function audit(actorId: string, action: string, detail: unknown) {
  await query(
    "INSERT INTO dbo.admin_audit_log (actor_id, action, detail_json) VALUES (@a, @b, @c)",
    { a: actorId, b: action, c: JSON.stringify(detail ?? null) },
  );
}
