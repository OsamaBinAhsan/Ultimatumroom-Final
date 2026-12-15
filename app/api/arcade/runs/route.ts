import { route, jsonBody, str } from "@/lib/api";
import { getOrCreatePlayer } from "@/lib/auth";
import { AppError } from "@/lib/db";
import { getGame } from "@/lib/games/registry";
import { SOLO_SIMS } from "@/lib/games/sim";
import { startRun } from "@/lib/arcade";
import { rateLimit } from "@/lib/platform";

/** Starts a server-tracked solo run: the server picks the seed and the clock starts now. */
export const POST = route(async (req) => {
  const body = await jsonBody(req);
  const game = getGame(str(body.slug, "slug", { max: 100 }));
  if (!game || game.tier !== "SOLO" || !SOLO_SIMS[game.slug]) throw new AppError("Unknown solo game.", 404);
  const user = await getOrCreatePlayer();
  await rateLimit(`run:${user.id}`, 40, 600);
  const run = await startRun(user.id, game);
  return { ok: true, runId: run.runId, seed: run.seed, loadout: run.loadout, player: { username: user.username, isGuest: user.isGuest } };
});
