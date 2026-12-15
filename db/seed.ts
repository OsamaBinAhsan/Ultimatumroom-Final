import { query, queryOne } from "../lib/db";
import { GAMES } from "../lib/games/registry";
import { SAMPLE_POSTS } from "./sample-posts";

export const EDITORIAL_USER_ID = "editorial-desk";

interface SeedItem {
  id: string; name: string; category: string; slot: string | null; game: string | null; price: number; stock?: number; active?: boolean;
  meta: Record<string, unknown>;
}

export const SHOP_ITEMS: SeedItem[] = [
  { id: "skin_cyan_phantom", name: "Cyan Phantom", category: "GAME_LOADOUT", slot: "VISUAL_SKIN", game: null, price: 150, meta: { assetKey: "phantom", primaryColor: "#00f0ff", accentColor: "#ff0077", description: "Electric cyan hull with magenta trim. Recolours ships, chefs, runners and chess pieces." } },
  { id: "skin_matcha_ghost", name: "Matcha Ghost", category: "GAME_LOADOUT", slot: "VISUAL_SKIN", game: null, price: 250, meta: { assetKey: "matcha", primaryColor: "#2bd980", accentColor: "#ede8de", description: "Soft green body, smoked-cream highlights." } },
  { id: "skin_race_red", name: "Race Red", category: "GAME_LOADOUT", slot: "VISUAL_SKIN", game: null, price: 300, meta: { assetKey: "race", primaryColor: "#d92b2b", accentColor: "#e8dfcf", description: "Newsroom red with aged-paper accents." } },
  { id: "skin_gold_bullion", name: "Gold Bullion", category: "GAME_LOADOUT", slot: "VISUAL_SKIN", game: null, price: 600, meta: { assetKey: "bullion", primaryColor: "#eab308", accentColor: "#ffffff", description: "The flex. Solid gold with white-hot edges." } },
  { id: "juice_magenta_burst", name: "Magenta Burst", category: "GAME_LOADOUT", slot: "ACTION_JUICE", game: null, price: 120, meta: { particleColor: "#ff0077", trailEffect: true, shakeMultiplier: 1.2, description: "Hot-pink explosions, motion trails and a little extra shake." } },
  { id: "juice_gold_rain", name: "Gold Rain", category: "GAME_LOADOUT", slot: "ACTION_JUICE", game: null, price: 350, meta: { particleColor: "#eab308", trailEffect: true, shakeMultiplier: 1, description: "Every hit sheds gold sparks." } },
  { id: "juice_zen", name: "Zen Mode", category: "GAME_LOADOUT", slot: "ACTION_JUICE", game: null, price: 60, meta: { particleColor: "#00f0ff", trailEffect: false, shakeMultiplier: 0.3, description: "Minimal particles and almost no screen shake. Easier on the eyes." } },
  { id: "gear_kitchen_stove", name: "Turbo Burner (Pixel Kitchen Rush)", category: "GAME_LOADOUT", slot: "GAME_GEAR", game: "g_pixel_kitchen_rush", price: 500, meta: { modifierKey: "cook_speed_multiplier", numericValue: 1.15, description: "+15% stove cook speed for your team in Pixel Kitchen Rush." } },
  { id: "gear_asteroid_trigger", name: "Hair Trigger (Neon Asteroid Blitz)", category: "GAME_LOADOUT", slot: "GAME_GEAR", game: "g_neon_asteroid_blitz", price: 450, meta: { modifierKey: "fire_rate_multiplier", numericValue: 1.1, description: "+10% missile fire rate in Neon Asteroid Blitz." } },
  { id: "gear_dungeon_magnet", name: "Lodestone (Dungeon Loot Dash)", category: "GAME_LOADOUT", slot: "GAME_GEAR", game: "g_dungeon_loot_dash", price: 400, meta: { modifierKey: "magnet_duration_multiplier", numericValue: 1.2, description: "Coin magnets last 20% longer in Dungeon Loot Dash." } },
  { id: "gear_slicer_cells", name: "Overclocked Cells (Cyber Slicer 2099)", category: "GAME_LOADOUT", slot: "GAME_GEAR", game: "g_cyber_slicer_2099", price: 400, meta: { modifierKey: "energy_regen_multiplier", numericValue: 1.1, description: "+10% energy regained per hit in Cyber Slicer 2099." } },
  { id: "audio_retro_8bit", name: "Retro 8-Bit", category: "GAME_LOADOUT", slot: "AUDIO_THEME", game: null, price: 50, meta: { proceduralPreset: "RETRO_8BIT", description: "Square-wave bleeps and noise-channel booms." } },
  { id: "audio_high_tech_chip", name: "High-Tech Chip", category: "GAME_LOADOUT", slot: "AUDIO_THEME", game: null, price: 200, meta: { proceduralPreset: "HIGH_TECH_CHIP", description: "Crisp FM clicks and glassy arpeggios." } },
  { id: "audio_synthwave", name: "Synthwave", category: "GAME_LOADOUT", slot: "AUDIO_THEME", game: null, price: 300, meta: { proceduralPreset: "SYNTHWAVE", description: "Detuned saws, gated reverb, big analogue thumps." } },
  { id: "download_arcade_field_manual", name: "Arcade Field Manual (PDF)", category: "DIGITAL_DOWNLOAD", slot: null, game: null, price: 250, meta: { file: "arcade-field-manual.pdf", description: "A printable one-page cheat sheet: controls and the key tip for all seven UltimatumRoom titles." } },
  { id: "perk_partner_voucher_example", name: "Partner Voucher (example)", category: "SPONSORED_PERK", slot: null, game: null, price: 2500, stock: -1, active: false, meta: { sponsor: "Your partner brand", redeemUrl: "https://example.com/redeem", description: "Inactive example. Upload real codes in Shop Manager, then activate.", perUserLimit: 1 } },
];

export async function seedCore() {
  for (const g of GAMES) {
    await query(
      `MERGE dbo.games AS t USING (SELECT @id AS id) AS s ON t.id = s.id
       WHEN MATCHED THEN UPDATE SET slug = @slug, title = @title, tier = @tier, networking_model = @net, max_players = @max
       WHEN NOT MATCHED THEN INSERT (id, slug, title, tier, networking_model, max_players) VALUES (@id, @slug, @title, @tier, @net, @max);`,
      { id: g.id, slug: g.slug, title: g.title, tier: g.tier, net: g.networkingModel, max: g.maxPlayers },
    );
  }
  for (const it of SHOP_ITEMS) {
    const exists = await queryOne(`SELECT id FROM dbo.shop_items WHERE id = @id`, { id: it.id });
    if (exists) continue; // never overwrite prices/stock an admin has edited
    await query(
      `INSERT INTO dbo.shop_items (id, game_id, name, slug, category, slot_type, price_coins, stock_remaining, metadata_json, is_active)
       VALUES (@id, @game, @name, @slug, @category, @slot, @price, @stock, @meta, @active)`,
      { id: it.id, game: it.game, name: it.name, slug: it.id.replace(/_/g, "-"), category: it.category, slot: it.slot, price: it.price, stock: it.stock ?? -1, meta: JSON.stringify(it.meta), active: it.active !== false },
    );
  }
  for (const key of ["ECONOMY_FREEZE", "MAINTENANCE_MODE"]) {
    await query(`IF NOT EXISTS (SELECT 1 FROM dbo.platform_settings WHERE setting_key = @key) INSERT INTO dbo.platform_settings (setting_key, setting_value) VALUES (@key, 'false')`, { key });
  }
  // Byline account for house content. It has no password, so nobody can sign in as it.
  await query(
    `IF NOT EXISTS (SELECT 1 FROM dbo.user_profiles WHERE id = @id)
     INSERT INTO dbo.user_profiles (id, username, email, role) VALUES (@id, 'UltimatumRoom Editorial', 'editorial@ultimatumroom.invalid', 'EDITOR')`,
    { id: EDITORIAL_USER_ID },
  );
}

export async function seedSamples() {
  for (const p of SAMPLE_POSTS) {
    const exists = await queryOne(`SELECT id FROM dbo.posts WHERE slug = @slug`, { slug: p.slug });
    if (exists) continue;
    await query(
      `INSERT INTO dbo.posts (vertical, slug, title, excerpt, bluf_summary_json, body_markdown, vertical_meta_json, cover_image_url, author_id, status, published_at)
       VALUES (@vertical, @slug, @title, @excerpt, @bluf, @body, @meta, NULL, @author, 'PUBLISHED', DATEADD(HOUR, -@age, GETUTCDATE()))`,
      { vertical: p.vertical, slug: p.slug, title: p.title, excerpt: p.excerpt, bluf: JSON.stringify(p.bluf), body: p.body, meta: JSON.stringify(p.meta), author: EDITORIAL_USER_ID, age: p.ageHours },
    );
  }
}
