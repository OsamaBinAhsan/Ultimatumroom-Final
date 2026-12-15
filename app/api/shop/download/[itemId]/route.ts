import { readFile } from "node:fs/promises";
import path from "node:path";
import { requireUser } from "@/lib/auth";
import { queryOne } from "@/lib/db";

/** Serves a purchased DIGITAL_DOWNLOAD file. Files live outside /public so they can't be fetched for free. */
export async function GET(_req: Request, ctx: { params: Promise<{ itemId: string }> }) {
  const { itemId } = await ctx.params;
  let user;
  try { user = await requireUser(); } catch { return new Response("Sign in to download.", { status: 401 }); }
  const row = await queryOne<{ metadata_json: string; name: string }>(
    `SELECT s.metadata_json, s.name FROM dbo.player_inventory i JOIN dbo.shop_items s ON s.id = i.item_id
      WHERE i.player_id = @p AND i.item_id = @i AND s.category = 'DIGITAL_DOWNLOAD'`,
    { p: user.id, i: itemId },
  );
  if (!row) return new Response("Not found.", { status: 404 });
  let file = "";
  try { file = String(JSON.parse(row.metadata_json).file || ""); } catch { /* none */ }
  if (!/^[a-z0-9-]+\.pdf$/.test(file)) return new Response("Not found.", { status: 404 });
  try {
    const data = await readFile(path.join(process.cwd(), "assets", "downloads", file));
    return new Response(new Uint8Array(data), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${file}"`, "Cache-Control": "private, no-store" } });
  } catch {
    return new Response("File missing.", { status: 404 });
  }
}
