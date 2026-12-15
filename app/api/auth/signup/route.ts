import { randomUUID } from "node:crypto";
import { route, jsonBody, str, clientIp, EMAIL_RE } from "@/lib/api";
import { getCurrentUser, hashPassword, setSessionCookie, adminEmails } from "@/lib/auth";
import { withTx, query, queryOne, AppError, isUniqueViolation } from "@/lib/db";
import { rateLimit } from "@/lib/platform";

export const POST = route(async (req) => {
  await rateLimit(`signup:${clientIp(req)}`, 10, 3600);
  const body = await jsonBody(req);
  const username = str(body.username, "Username", { min: 3, max: 24 });
  if (!/^[a-zA-Z0-9_]+$/.test(username)) throw new AppError("Usernames can use letters, numbers and underscores.");
  if (/^guest/i.test(username)) throw new AppError("That username is reserved.");
  const email = str(body.email, "Email", { max: 255 }).toLowerCase();
  if (!EMAIL_RE.test(email)) throw new AppError("Enter a valid email address.");
  const password = str(body.password, "Password", { min: 10, max: 200 });
  const hash = await hashPassword(password);
  const role = adminEmails().includes(email) ? "SUPER_ADMIN" : "USER";

  const current = await getCurrentUser();
  try {
    const id = await withTx(async (tx) => {
      if (current?.isGuest) {
        // Upgrade the guest in place so coins and scores earned before sign-up are kept.
        await query(
          `UPDATE user_profiles SET username = @username, email = @email, role = @role, is_guest = 0, updated_at = UTC_TIMESTAMP(3) WHERE id = @id AND is_guest = 1`,
          { id: current.id, username, email, role },
          tx,
        );
        await query(`INSERT INTO user_credentials (user_id, password_hash) VALUES (@id, @hash)`, { id: current.id, hash }, tx);
        return current.id;
      }
      const newId = randomUUID();
      const params = { id: newId, username, email, role, hash };
      await query(`INSERT INTO user_profiles (id, username, email, role) VALUES (@id, @username, @email, @role)`, params, tx);
      await query(`INSERT INTO wallets (player_id) VALUES (@id)`, params, tx);
      await query(`INSERT INTO user_credentials (user_id, password_hash) VALUES (@id, @hash)`, params, tx);
      return newId;
    });
    await setSessionCookie(id, 1);
    const p = await queryOne<{ username: string }>(`SELECT username FROM user_profiles WHERE id = @id`, { id });
    return { ok: true, username: p?.username };
  } catch (err) {
    if (isUniqueViolation(err)) throw new AppError("That username or email is already taken.", 409);
    throw err;
  }
});
