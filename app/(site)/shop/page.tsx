import type { Metadata } from "next";
import ThemeScope from "@/components/layout/ThemeScope";
import ShopClient, { type ShopItem } from "@/components/shop/ShopClient";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { flag } from "@/lib/platform";
import { getGameById } from "@/lib/games/registry";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Shop: Loadouts, Gear & Sponsor Vouchers", description: "Spend the coins you earn in the arcade on skins, effects, game gear, audio themes and limited sponsor vouchers." };

export default async function ShopPage() {
  const user = await getCurrentUser();
  const rows = await query<{ id: string; name: string; category: string; slot_type: string | null; game_id: string | null; price_coins: number; stock_remaining: number; metadata_json: string; available: number | null }>(
    `SELECT s.id, s.name, s.category, s.slot_type, s.game_id, s.price_coins, s.stock_remaining, s.metadata_json,
            CASE WHEN s.category = 'SPONSORED_PERK' THEN (SELECT COUNT(*) FROM dbo.reward_serials_pool r WHERE r.item_id = s.id AND r.is_redeemed = 0) END AS available
       FROM dbo.shop_items s WHERE s.is_active = 1 ORDER BY CASE s.category WHEN 'GAME_LOADOUT' THEN 0 WHEN 'PROFILE_COSMETIC' THEN 1 WHEN 'DIGITAL_DOWNLOAD' THEN 2 ELSE 3 END, s.slot_type, s.price_coins`,
  );
  const items: ShopItem[] = rows.map((r) => {
    let m: Record<string, unknown> = {};
    try { m = JSON.parse(r.metadata_json); } catch { /* empty */ }
    const primary = String(m.primaryColor ?? m.particleColor ?? (r.slot_type === "GAME_GEAR" ? "#eab308" : r.slot_type === "AUDIO_THEME" ? "#00f0ff" : "#eab308"));
    return {
      id: r.id, name: r.name, category: r.category, slot: r.slot_type, gameTitle: r.game_id ? getGameById(r.game_id)?.title ?? null : null,
      price: r.price_coins, stock: r.stock_remaining, available: r.available, description: String(m.description ?? ""),
      primary: /^#[0-9a-f]{6}$/i.test(primary) ? primary : "#eab308", accent: /^#[0-9a-f]{6}$/i.test(String(m.accentColor)) ? String(m.accentColor) : "#00f0ff",
    };
  });
  let owned: string[] = [];
  const equipped: Record<string, string> = {};
  if (user) {
    const inv = await query<{ item_id: string; slot_type: string | null; is_equipped: boolean }>(`SELECT item_id, slot_type, is_equipped FROM dbo.player_inventory WHERE player_id = @u`, { u: user.id });
    owned = inv.map((i) => i.item_id);
    for (const i of inv) if (i.is_equipped && i.slot_type) equipped[i.slot_type] = i.item_id;
  }
  const frozen = (await flag("ECONOMY_FREEZE")) || (await flag("MAINTENANCE_MODE"));
  return (
    <ThemeScope theme="shop">
      <div className="wrap" style={{ padding: "40px var(--gutter) 24px" }}>
        <p className="kicker">Virtual economy</p>
        <h1 className="display display-l" style={{ margin: "10px 0 0" }}>The coin shop.</h1>
      </div>
      <ShopClient items={items} owned={owned} equipped={equipped} user={user ? { coins: user.coins, isGuest: user.isGuest } : null} frozen={frozen} />
    </ThemeScope>
  );
}
