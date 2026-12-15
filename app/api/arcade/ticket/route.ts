import { route } from "@/lib/api";
import { getOrCreatePlayer } from "@/lib/auth";
import { rateLimit } from "@/lib/platform";
import { signTicket } from "@/lib/realtime/ticket";

/** Issues a 2-minute ticket for the realtime game server. Guests get one too. */
export const POST = route(async () => {
  const user = await getOrCreatePlayer();
  await rateLimit(`ticket:${user.id}`, 60, 600);
  const ticket = await signTicket({ userId: user.id, username: user.username, isGuest: user.isGuest });
  return { ok: true, ticket, url: process.env.NEXT_PUBLIC_REALTIME_URL || "http://localhost:4001", player: { id: user.id, username: user.username, isGuest: user.isGuest } };
});
