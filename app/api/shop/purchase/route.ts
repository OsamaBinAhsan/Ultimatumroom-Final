import { route, jsonBody, str } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { withTx, query, queryOne, execute, AppError, ISOLATION } from "@/lib/db";
import { assertEconomyOpen, moveCoins, rateLimit } from "@/lib/platform";

/**
 * Atomic purchase (doc §7.2) with fixes: the buyer comes from the session
 * (never the request body), ownership and per-user voucher limits are checked,
 * stock can't go negative, and the kill-switch is honoured.
 */
export const POST = route(async (req) => {
  const user = await requireUser();
  await assertEconomyOpen();
  await rateLimit(`buy:${user.id}`, 20, 60);
  const body = await jsonBody(req);
  const itemId = str(body.itemId, "itemId", { max: 64 });

  return withTx(async (tx) => {
    const item = await queryOne<{ id: string; name: string; category: string; slot_type: string | null; price_coins: number; stock_remaining: number; metadata_json: string }>(
      `SELECT id, name, category, slot_type, price_coins, stock_remaining, metadata_json
         FROM shop_items WHERE id = @itemId AND is_active = 1 FOR UPDATE`,
      { itemId }, tx,
    );
    if (!item) throw new AppError("Item unavailable or inactive.", 404);
    if (item.stock_remaining === 0) throw new AppError("Item out of stock.", 409);
    let meta: Record<string, unknown> = {};
    try { meta = JSON.parse(item.metadata_json); } catch { /* keep empty */ }

    const isVoucher = item.category === "SPONSORED_PERK";
    if (!isVoucher) {
      const owned = await queryOne(`SELECT 1 AS x FROM player_inventory WHERE player_id = @p AND item_id = @i`, { p: user.id, i: item.id }, tx);
      if (owned) throw new AppError("You already own this item.", 409);
    } else {
      const limit = Number.isInteger(meta.perUserLimit) ? Number(meta.perUserLimit) : 1;
      const mine = await queryOne<{ n: number }>(`SELECT COUNT(*) AS n FROM reward_serials_pool WHERE item_id = @i AND redeemed_by_user_id = @p`, { i: item.id, p: user.id }, tx);
      if ((mine?.n ?? 0) >= limit) throw new AppError("You've already claimed this voucher.", 409);
    }

    const newBalance = await moveCoins(tx, { playerId: user.id, delta: -item.price_coins, type: "SHOP_PURCHASE", referenceId: item.id });

    if (item.stock_remaining > 0) {
      const dec = await execute(`UPDATE shop_items SET stock_remaining = stock_remaining - 1 WHERE id = @i AND stock_remaining > 0`, { i: item.id }, tx);
      if (dec.affectedRows === 0) throw new AppError("Item out of stock.", 409);
    }

    let claimedSerial: string | null = null;
    if (isVoucher) {
      // take one free code and mark it ours (buyers of this item already queue on its shop_items lock)
      const serial = await queryOne<{ id: number; serial_code: string }>(
        `SELECT id, serial_code FROM reward_serials_pool
          WHERE item_id = @i AND is_redeemed = 0
          ORDER BY id LIMIT 1 FOR UPDATE`,
        { i: item.id }, tx,
      );
      if (!serial) throw new AppError("No voucher codes left in this pool.", 409);
      await query(
        `UPDATE reward_serials_pool SET is_redeemed = 1, redeemed_by_user_id = @p, redeemed_at = UTC_TIMESTAMP(3) WHERE id = @id`,
        { id: serial.id, p: user.id }, tx,
      );
      claimedSerial = serial.serial_code;
    } else {
      await query(`INSERT INTO player_inventory (player_id, item_id, slot_type, is_equipped) VALUES (@p, @i, @slot, 0)`, { p: user.id, i: item.id, slot: item.slot_type }, tx);
    }

    return {
      ok: true,
      newBalance,
      claimedSerial,
      redeemUrl: isVoucher && typeof meta.redeemUrl === "string" && /^https:\/\//.test(meta.redeemUrl) ? meta.redeemUrl : null,
      downloadUrl: item.category === "DIGITAL_DOWNLOAD" ? `/api/shop/download/${encodeURIComponent(item.id)}` : null,
      item: { id: item.id, name: item.name, category: item.category, slotType: item.slot_type },
    };
  // READ COMMITTED: every check above runs after the shop_items FOR UPDATE lock, so it reads
  // what earlier buyers of this item committed (MySQL and TiDB alike).
  }, ISOLATION.READ_COMMITTED);
});
