import { route, jsonBody, str, int } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { withTx, query, queryOne, AppError } from "@/lib/db";
import { audit, moveCoins } from "@/lib/platform";

/** SUPER_ADMIN: change a user's role or adjust their wallet (writes an ADMIN_ADJUST ledger row). */
export const POST = route(async (req) => {
  const admin = await requireRole("SUPER_ADMIN");
  const body = await jsonBody(req);
  const userId = str(body.userId, "userId", { max: 64 });
  const target = await queryOne<{ id: string; username: string; is_guest: boolean }>(`SELECT id, username, is_guest FROM dbo.user_profiles WHERE id = @userId`, { userId });
  if (!target) throw new AppError("User not found.", 404);

  if (body.action === "role") {
    const role = str(body.role, "role", { max: 20 });
    if (!["USER", "EDITOR", "SUPER_ADMIN"].includes(role)) throw new AppError("Unknown role.");
    if (target.is_guest) throw new AppError("Guests can't be staff.");
    if (target.id === admin.id && role !== "SUPER_ADMIN") throw new AppError("You can't demote yourself.");
    await query(`UPDATE dbo.user_profiles SET role = @role, updated_at = GETUTCDATE() WHERE id = @userId`, { role, userId });
    await query(`UPDATE dbo.user_credentials SET session_version = session_version + 1 WHERE user_id = @userId AND @self = 0`, { userId, self: target.id === admin.id ? 1 : 0 });
    await audit(admin.id, "ROLE_CHANGE", { userId, username: target.username, role });
    return { ok: true };
  }
  if (body.action === "adjust") {
    const delta = int(body.delta, "Coin adjustment", { min: -1_000_000, max: 1_000_000 });
    if (delta === 0) throw new AppError("Adjustment can't be zero.");
    const reason = str(body.reason, "Reason", { min: 3, max: 90 });
    const balance = await withTx((tx) => moveCoins(tx, { playerId: userId, delta, type: "ADMIN_ADJUST", referenceId: reason }));
    await audit(admin.id, "WALLET_ADJUST", { userId, username: target.username, delta, reason, balance });
    return { ok: true, balance };
  }
  throw new AppError("Unknown action.");
});
