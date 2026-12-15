import { SignJWT, jwtVerify } from "jose";

/**
 * Short-lived tickets that let a browser open a realtime socket. The web app
 * signs one for the logged-in (or guest) player; the realtime server verifies
 * it. This works across origins/subdomains without sharing cookies.
 */
const AUD = "ultimatumroom-realtime";

function key() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("AUTH_SECRET must be set to at least 32 characters.");
  return new TextEncoder().encode(s);
}

export interface TicketClaims { userId: string; username: string; isGuest: boolean }

export async function signTicket(c: TicketClaims) {
  return new SignJWT({ u: c.username, g: c.isGuest })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(c.userId)
    .setAudience(AUD)
    .setIssuedAt()
    .setExpirationTime("2m")
    .sign(key());
}

export async function verifyTicket(token: string): Promise<TicketClaims | null> {
  try {
    const { payload } = await jwtVerify(token, key(), { audience: AUD, algorithms: ["HS256"] });
    if (!payload.sub) return null;
    return { userId: payload.sub, username: String(payload.u ?? "player"), isGuest: !!payload.g };
  } catch {
    return null;
  }
}
