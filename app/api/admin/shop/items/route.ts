import { route, jsonBody, str, int } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { query, queryOne, AppError, isUniqueViolation } from "@/lib/db";
import { slugify } from "@/lib/posts";
import { audit } from "@/lib/platform";
import { getGameById } from "@/lib/games/registry";

const CATEGORIES = ["GAME_LOADOUT", "PROFILE_COSMETIC", "SPONSORED_PERK", "DIGITAL_DOWNLOAD"];
const SLOTS = ["VISUAL_SKIN", "ACTION_JUICE", "GAME_GEAR", "AUDIO_THEME"];

function parse(body: Record<string, unknown>) {
  const name = str(body.name, "Name", { min: 2, max: 150 });
  const slug = slugify(typeof body.slug === "string" && body.slug ? body.slug : name);
  const category = str(body.category, "Category", { max: 50 });
  if (!CATEGORIES.includes(category)) throw new AppError("Unknown category.");
  const slotType = body.slotType ? str(body.slotType, "Slot", { max: 32 }) : null;
  if (slotType && !SLOTS.includes(slotType)) throw new AppError("Unknown slot.");
  if ((category === "GAME_LOADOUT" || category === "PROFILE_COSMETIC") && !slotType) throw new AppError("Loadout items need a slot.");
  if ((category === "SPONSORED_PERK" || category === "DIGITAL_DOWNLOAD") && slotType) throw new AppError("Vouchers and downloads don't go in a slot.");
  const gameId = body.gameId ? str(body.gameId, "Game", { max: 64 }) : null;
  if (gameId && !getGameById(gameId)) throw new AppError("Unknown game.");
  if (slotType === "GAME_GEAR" && !gameId) throw new AppError("Game gear must belong to one game.");
  const price = int(body.priceCoins, "Price", { min: 0, max: 1_000_000 });
  const stock = int(body.stockRemaining ?? -1, "Stock", { min: -1, max: 10_000_000 });
  let metadata: Record<string, unknown>;
  try { metadata = typeof body.metadata === "string" ? JSON.parse(body.metadata) : (body.metadata as Record<string, unknown>) ?? {}; } catch { throw new AppError("Metadata must be valid JSON."); }
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) throw new AppError("Metadata must be a JSON object.");
  if (slotType === "GAME_GEAR") {
    const v = Number(metadata.numericValue);
    if (typeof metadata.modifierKey !== "string" || !Number.isFinite(v) || v < 0.5 || v > 1.5) throw new AppError("Gear needs modifierKey and a numericValue between 0.5 and 1.5.");
  }
  const isActive = body.isActive !== false;
  return { name, slug, category, slotType, gameId, price, stock, metadata: JSON.stringify(metadata), isActive };
}

export const POST = route(async (req) => {
  const user = await requireRole("SUPER_ADMIN");
  const f = parse(await jsonBody(req));
  const id = `item_${f.slug}`.slice(0, 64);
  try {
    await query(
      `INSERT INTO dbo.shop_items (id, game_id, name, slug, category, slot_type, price_coins, stock_remaining, metadata_json, is_active)
       VALUES (@id, @gameId, @name, @slug, @category, @slotType, @price, @stock, @metadata, @isActive)`,
      { id, ...f },
    );
  } catch (err) {
    if (isUniqueViolation(err)) throw new AppError("An item with that slug already exists.", 409);
    throw err;
  }
  await audit(user.id, "SHOP_ITEM_CREATE", { id, name: f.name, price: f.price });
  return { ok: true, id };
});

export const PUT = route(async (req) => {
  const user = await requireRole("SUPER_ADMIN");
  const body = await jsonBody(req);
  const id = str(body.id, "id", { max: 64 });
  const f = parse(body);
  const row = await queryOne(
    `UPDATE dbo.shop_items SET game_id = @gameId, name = @name, category = @category, slot_type = @slotType, price_coins = @price,
            stock_remaining = @stock, metadata_json = @metadata, is_active = @isActive
     OUTPUT INSERTED.id WHERE id = @id`,
    { id, ...f },
  );
  if (!row) throw new AppError("Item not found.", 404);
  await audit(user.id, "SHOP_ITEM_UPDATE", { id, price: f.price, active: f.isActive });
  return { ok: true, id };
});
