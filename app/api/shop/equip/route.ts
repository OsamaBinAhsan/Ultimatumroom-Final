import { route, jsonBody, str } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { withTx, query, queryOne, AppError } from "@/lib/db";

/** Equips an owned item (or clears a slot when itemId is null). One item per slot. */
export const POST = route(async (req) => {
  const user = await requireUser();
  const body = await jsonBody(req);
  const slot = str(body.slot, "slot", { max: 32 });
  if (!["VISUAL_SKIN", "ACTION_JUICE", "GAME_GEAR", "AUDIO_THEME"].includes(slot)) throw new AppError("Unknown slot.");
  const itemId = body.itemId == null ? null : str(body.itemId, "itemId", { max: 64 });

  await withTx(async (tx) => {
    if (itemId) {
      const owned = await queryOne(`SELECT 1 AS x FROM dbo.player_inventory WHERE player_id = @p AND item_id = @i AND slot_type = @slot`, { p: user.id, i: itemId, slot }, tx);
      if (!owned) throw new AppError("You don't own that item for this slot.", 404);
    }
    await query(`UPDATE dbo.player_inventory SET is_equipped = 0 WHERE player_id = @p AND slot_type = @slot AND is_equipped = 1`, { p: user.id, slot }, tx);
    if (itemId) await query(`UPDATE dbo.player_inventory SET is_equipped = 1 WHERE player_id = @p AND item_id = @i`, { p: user.id, i: itemId }, tx);
  });
  return { ok: true };
});
