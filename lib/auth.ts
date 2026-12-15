import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { randomBytes, scrypt as _scrypt, timingSafeEqual, randomUUID } from "node:crypto";
import { promisify } from "node:util";
import { query, queryOne, withTx, AppError } from "./db";

const scrypt = promisify(_scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

export const SESSION_COOKIE = "ur_session";
const SESSION_DAYS = 60;

export type Role = "USER" | "EDITOR" | "SUPER_ADMIN";
export interface CurrentUser {
  id: string;
  username: string;
  email: string;
  role: Role;
  xp: number;
  isGuest: boolean;
  coins: number;
}

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("AUTH_SECRET must be set to at least 32 characters.");
  return new TextEncoder().encode(s);
}

export async function hashPassword(pw: string) {
  const salt = randomBytes(16);
  const key = await scrypt(pw, salt, 64);
  return ["scrypt", salt.toString("hex"), key.toString("hex")].join("$");
}

export async function verifyPassword(pw: string, stored: string) {
  const [alg, saltHex, keyHex] = stored.split("$");
  if (alg !== "scrypt" || !saltHex || !keyHex) return false;
  const key = await scrypt(pw, Buffer.from(saltHex, "hex"), 64);
  const expected = Buffer.from(keyHex, "hex");
  return expected.length === key.length && timingSafeEqual(expected, key);
}

export async function signSession(userId: string, version: number) {
  return new SignJWT({ v: version })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(secret());
}

export async function readSessionToken(token: string | undefined) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    if (!payload.sub) return null;
    return { userId: payload.sub, version: Number(payload.v ?? 1) };
  } catch {
    return null;
  }
}

export async function setSessionCookie(userId: string, version = 1) {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, await signSession(userId, version), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 86400,
  });
}

export async function clearSessionCookie() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** Loads the signed-in (or guest) user fresh from the database, once per request. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await readSessionToken(token);
  if (!session) return null;
  return loadUser(session.userId, session.version);
});

export async function loadUser(userId: string, version: number): Promise<CurrentUser | null> {
  const row = await queryOne<{
    id: string; username: string; email: string; role: Role; xp_total: number; is_guest: boolean;
    coin_balance: number | null; session_version: number | null;
  }>(
    `SELECT p.id, p.username, p.email, p.role, p.xp_total, p.is_guest, w.coin_balance, c.session_version
       FROM user_profiles p
       LEFT JOIN wallets w ON w.player_id = p.id
       LEFT JOIN user_credentials c ON c.user_id = p.id
      WHERE p.id = @id`,
    { id: userId },
  );
  if (!row) return null;
  if (row.session_version !== null && row.session_version !== version) return null;
  return {
    id: row.id,
    username: row.username,
    email: row.is_guest ? "" : row.email,
    role: row.role,
    xp: row.xp_total,
    isGuest: !!row.is_guest,
    coins: row.coin_balance ?? 0,
  };
}

export async function requireUser(opts: { allowGuest?: boolean } = {}) {
  const user = await getCurrentUser();
  if (!user) throw new AppError("Please sign in first.", 401);
  if (user.isGuest && !opts.allowGuest) throw new AppError("Create a free account to do this.", 401);
  return user;
}

export async function requireRole(...roles: Role[]) {
  const user = await requireUser();
  if (!roles.includes(user.role)) throw new AppError("You do not have access to this.", 403);
  return user;
}

/** Creates a guest profile + wallet so people can play before signing up. */
export async function createGuest(): Promise<CurrentUser> {
  const id = randomUUID();
  const handle = `guest-${randomBytes(3).toString("hex")}`;
  const params = { id, username: handle, email: `${id}@guest.invalid` };
  await withTx(async (tx) => {
    await query(`INSERT INTO user_profiles (id, username, email, is_guest) VALUES (@id, @username, @email, 1)`, params, tx);
    await query(`INSERT INTO wallets (player_id) VALUES (@id)`, params, tx);
  });
  await setSessionCookie(id, 1);
  return { id, username: handle, email: "", role: "USER", xp: 0, isGuest: true, coins: 0 };
}

export async function getOrCreatePlayer() {
  return (await getCurrentUser()) ?? (await createGuest());
}

export function adminEmails() {
  return (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}
