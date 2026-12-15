import { route, jsonBody, str } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { AppError } from "@/lib/db";
import { getGameById } from "@/lib/games/registry";
import { SOLO_SIMS } from "@/lib/games/sim";
import { replay, TICK_MS, type GearMods } from "@/lib/games/sim/common";
import { loadRun, rejectRun, settleScore } from "@/lib/arcade";
import { rateLimit } from "@/lib/platform";

/**
 * Verifies a solo run. The browser sends only its input log; the server replays
 * it from the seed it issued and computes the score. Guardrails (doc §10.2):
 * one submission per run, real elapsed time must cover the simulated time,
 * score-per-second ceiling per game, and per-player rate limits.
 */
export const POST = route(async (req) => {
  const user = await requireUser({ allowGuest: true });
  await rateLimit(`score:${user.id}`, 30, 600);
  const body = await jsonBody(req, 400_000);
  const runId = str(body.runId, "runId", { max: 64 });
  const inputs = body.inputs;
  if (!Array.isArray(inputs) || inputs.length % 2 !== 0 || inputs.length > 200_000 || !inputs.every((n) => Number.isInteger(n) && n >= 0 && n <= 1_000_000)) {
    throw new AppError("Malformed replay.");
  }

  const run = await loadRun(runId);
  if (!run || run.user_id !== user.id) throw new AppError("Run not found.", 404);
  if (run.status !== "STARTED") throw new AppError("This run was already submitted.", 409);
  const game = getGameById(run.game_id);
  const sim = game && SOLO_SIMS[game.slug];
  if (!game || !sim) throw new AppError("Unknown game.", 404);

  let gear: GearMods = {};
  try { gear = run.loadout_json ? JSON.parse(run.loadout_json) : {}; } catch { /* no gear */ }

  const result = replay(sim, run.seed, gear, inputs as number[]);
  const simulatedMs = result.ticks * TICK_MS;
  const elapsedMs = Number(run.elapsed_ms);

  // A run cannot finish faster than real time (no speed hacks / pre-computed replays).
  if (elapsedMs + 3000 < simulatedMs * 0.95) {
    await rejectRun(runId, `too fast: ${elapsedMs}ms real vs ${Math.round(simulatedMs)}ms simulated`);
    throw new AppError("Run rejected: timing did not match.", 422);
  }
  if (elapsedMs > simulatedMs + 30 * 60 * 1000) {
    await rejectRun(runId, "stale run");
    throw new AppError("This run expired. Start a new one.", 410);
  }
  const seconds = Math.max(1, simulatedMs / 1000);
  if (result.score / seconds > game.maxScorePerSecond) {
    await rejectRun(runId, `score rate ${Math.round(result.score / seconds)}/s`);
    throw new AppError("Run rejected by score validation.", 422);
  }

  const res = await settleScore({ runId, userId: user.id, game, score: result.score, metadata: { ticks: result.ticks } });
  return { ok: true, ...res, isGuest: user.isGuest };
});
