import { route, jsonBody, str, clientIp } from "@/lib/api";
import { verifyPassword, setSessionCookie } from "@/lib/auth";
import { queryOne, AppError } from "@/lib/db";
import { rateLimit } from "@/lib/platform";

export const POST = route(async (req) => {
  const body = await jsonBody(req);
  const login = str(body.login, "Email or username", { max: 255 }).toLowerCase();
  const password = str(body.password, "Password", { max: 200 });
  await rateLimit(`login:${clientIp(req)}`, 20, 900);
  await rateLimit(`login-acct:${login}`, 8, 900);
  const row = await queryOne<{ id: string; password_hash: string; session_version: number }>(
    `SELECT p.id, c.password_hash, c.session_version FROM dbo.user_profiles p
       JOIN dbo.user_credentials c ON c.user_id = p.id
      WHERE p.is_guest = 0 AND (LOWER(p.email) = @login OR LOWER(p.username) = @login)`,
    { login },
  );
  // Same message and similar work whether or not the account exists.
  const ok = row ? await verifyPassword(password, row.password_hash) : await verifyPassword(password, "scrypt$00$00");
  if (!row || !ok) throw new AppError("Wrong email/username or password.", 401);
  await setSessionCookie(row.id, row.session_version);
  return { ok: true };
});
