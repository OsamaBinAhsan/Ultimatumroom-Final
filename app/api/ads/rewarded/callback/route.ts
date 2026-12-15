import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { queryOne, execute, withTx } from "@/lib/db";
import { moveCoins, coinsEarnedToday, DAILY_GAME_COIN_CAP, flag } from "@/lib/platform";

/**
 * Rewarded-video server-side verification (SSV) callback.
 *
 * The ad network calls this URL (server to server) after a viewer finishes a
 * rewarded video. Signature: hex HMAC-SHA256 of "run_id:user_id:ts" with
 * REWARDED_AD_SSV_SECRET. The reward doubles the *coins* of that one run
 * (still inside the daily cap). It never touches leaderboard scores.
 * Map your ad network's SSV parameters onto these names when you connect one.
 */
export async function GET(req: Request) {
  const secret = process.env.REWARDED_AD_SSV_SECRET;
  if (!secret) return NextResponse.json({ ok: false, error: "Rewarded ads are not configured." }, { status: 404 });

  const url = new URL(req.url);
  const runId = url.searchParams.get("run_id") || "";
  const userId = url.searchParams.get("user_id") || "";
  const ts = Number(url.searchParams.get("ts") || 0);
  const sig = url.searchParams.get("sig") || "";
  if (!runId || !userId || !ts || !/^[0-9a-f]{64}$/.test(sig)) return NextResponse.json({ ok: false }, { status: 400 });
  if (Math.abs(Date.now() / 1000 - ts) > 600) return NextResponse.json({ ok: false, error: "expired" }, { status: 400 });

  const expected = createHmac("sha256", secret).update(`${runId}:${userId}:${ts}`).digest();
  if (!timingSafeEqual(expected, Buffer.from(sig, "hex"))) return NextResponse.json({ ok: false }, { status: 401 });
  if ((await flag("ECONOMY_FREEZE")) || (await flag("MAINTENANCE_MODE"))) return NextResponse.json({ ok: false, error: "economy paused" }, { status: 503 });

  const granted = await withTx(async (tx) => {
    // the UPDATE claims the bonus once (it locks the row); the SELECT reads the reward it doubles
    const claimed = await execute(
      `UPDATE game_runs SET ad_bonus_claimed = 1
        WHERE id = @runId AND user_id = @userId AND status = 'SCORED' AND ad_bonus_claimed = 0
          AND finished_at > (UTC_TIMESTAMP(3) - INTERVAL 30 MINUTE)`,
      { runId, userId },
      tx,
    );
    if (claimed.affectedRows === 0) return 0;
    const run = await queryOne<{ coins_awarded: number | null }>(`SELECT coins_awarded FROM game_runs WHERE id = @runId`, { runId }, tx);
    if (!run || !run.coins_awarded) return 0;
    const room = DAILY_GAME_COIN_CAP - (await coinsEarnedToday(tx, userId));
    const bonus = Math.max(0, Math.min(run.coins_awarded, room));
    if (bonus > 0) await moveCoins(tx, { playerId: userId, delta: bonus, type: "AD_BONUS", referenceId: runId, idempotencyKey: `ad:${runId}` });
    return bonus;
  });
  return NextResponse.json({ ok: true, bonus: granted });
}
