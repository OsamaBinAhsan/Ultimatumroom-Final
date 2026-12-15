import ShopManager, { type AdminItem } from "@/components/admin/ShopManager";
import { requireSuperAdminPage } from "@/lib/admin-guard";
import { query } from "@/lib/db";
import { GAMES } from "@/lib/games/registry";

export default async function AdminShop() {
  await requireSuperAdminPage();
  const rows = await query<{ id: string; name: string; slug: string; category: string; slot_type: string | null; game_id: string | null; price_coins: number; stock_remaining: number; metadata_json: string; is_active: boolean; available: number; redeemed: number }>(
    `SELECT s.id, s.name, s.slug, s.category, s.slot_type, s.game_id, s.price_coins, s.stock_remaining, s.metadata_json, s.is_active,
            (SELECT COUNT(*) FROM dbo.reward_serials_pool r WHERE r.item_id = s.id AND r.is_redeemed = 0) AS available,
            (SELECT COUNT(*) FROM dbo.reward_serials_pool r WHERE r.item_id = s.id AND r.is_redeemed = 1) AS redeemed
       FROM dbo.shop_items s ORDER BY s.category, s.slot_type, s.price_coins`,
  );
  const items: AdminItem[] = rows.map((r) => {
    let pretty = r.metadata_json;
    try { pretty = JSON.stringify(JSON.parse(r.metadata_json), null, 2); } catch { /* keep raw */ }
    return { id: r.id, name: r.name, slug: r.slug, category: r.category, slotType: r.slot_type, gameId: r.game_id, priceCoins: r.price_coins, stockRemaining: r.stock_remaining, metadata: pretty, isActive: r.is_active, available: r.available, redeemed: r.redeemed };
  });
  return (
    <div className="admin-page">
      <header className="admin-head"><div><p className="kicker">Virtual economy</p><h1 className="display display-m">Shop manager</h1></div></header>
      <ShopManager items={items} games={GAMES.map((g) => ({ id: g.id, title: g.title }))} />
    </div>
  );
}
