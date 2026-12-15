import { route } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const GET = route(async () => {
  const u = await getCurrentUser();
  if (!u) return { ok: true, user: null };
  return { ok: true, user: { username: u.username, coins: u.coins, xp: u.xp, role: u.role, isGuest: u.isGuest } };
});
