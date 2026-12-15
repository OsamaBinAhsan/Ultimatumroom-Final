import { route, jsonBody, str } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { withTx, queryOne, AppError } from "@/lib/db";
import { audit } from "@/lib/platform";

/**
 * CSV bulk upload into reward_serials_pool. Accepts one code per line, or a CSV
 * whose first column is the code (a header row named "code"/"serial" is skipped).
 * Duplicates (in the file or already in the pool) are ignored and reported.
 */
export const POST = route(async (req) => {
  const user = await requireRole("SUPER_ADMIN");
  const body = await jsonBody(req, 2_000_000);
  const itemId = str(body.itemId, "Item", { max: 64 });
  const csv = str(body.csv, "CSV", { max: 1_900_000 });
  const item = await queryOne<{ category: string }>(`SELECT category FROM dbo.shop_items WHERE id = @itemId`, { itemId });
  if (!item) throw new AppError("Item not found.", 404);
  if (item.category !== "SPONSORED_PERK") throw new AppError("Serial pools are only for sponsored perk vouchers.");

  const codes = new Set<string>();
  let invalid = 0;
  for (const line of csv.split(/\r?\n/)) {
    let code = line.split(",")[0]?.trim().replace(/^"|"$/g, "") ?? "";
    if (!code || /^(code|serial|serial_code)$/i.test(code)) continue;
    code = code.slice(0, 121);
    if (code.length > 120 || !/^[\w\-.:#/]+$/.test(code)) { invalid++; continue; }
    codes.add(code);
  }
  if (codes.size === 0) throw new AppError("No valid codes found in that file.");
  if (codes.size > 50_000) throw new AppError("Upload at most 50,000 codes at a time.");

  const inserted = await withTx(async (tx) => {
    let n = 0;
    const list = [...codes];
    for (let i = 0; i < list.length; i += 500) {
      const chunk = list.slice(i, i + 500);
      const json = JSON.stringify(chunk);
      const res = await queryOne<{ n: number }>(
        `INSERT INTO dbo.reward_serials_pool (item_id, serial_code)
         SELECT @itemId, j.value FROM OPENJSON(@json) j
          WHERE NOT EXISTS (SELECT 1 FROM dbo.reward_serials_pool p WHERE p.item_id = @itemId AND p.serial_code = j.value);
         SELECT @@ROWCOUNT AS n;`,
        { itemId, json }, tx,
      );
      n += res?.n ?? 0;
    }
    return n;
  });
  const pool = await queryOne<{ available: number }>(`SELECT COUNT(*) AS available FROM dbo.reward_serials_pool WHERE item_id = @itemId AND is_redeemed = 0`, { itemId });
  await audit(user.id, "SERIALS_UPLOAD", { itemId, inserted, duplicates: codes.size - inserted, invalid });
  return { ok: true, inserted, duplicates: codes.size - inserted, invalid, available: pool?.available ?? 0 };
});
