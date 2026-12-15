import { test } from "node:test";
import assert from "node:assert/strict";
import { InputRecorder, replay, makeRng } from "../lib/games/sim/common";
import { SOLO_SIMS } from "../lib/games/sim";

/** Plays a run with pseudo-random inputs, records it, and checks the server replay matches. */
function playAndReplay(slug: string, seed: number, ticks: number) {
  const sim = SOLO_SIMS[slug];
  const rng = makeRng(seed ^ 0x5bd1e995);
  const state = sim.create(seed, {});
  const rec = new InputRecorder();
  let mask = 0;
  for (let t = 0; t < ticks && !sim.isOver(state); t++) {
    if (rng.next() < 0.1) mask = rng.int(0, 15);
    rec.push(mask);
    sim.step(state, mask);
  }
  const server = replay(sim, seed, {}, rec.data);
  return { client: sim.score(state), server: server.score, clientTicks: sim.tick(state), serverTicks: server.ticks };
}

for (const slug of Object.keys(SOLO_SIMS)) {
  test(`${slug}: server replay reproduces the browser score exactly`, () => {
    for (const seed of [1, 42, 987654321]) {
      const r = playAndReplay(slug, seed, 60 * 90);
      assert.equal(r.server, r.client);
      assert.equal(r.serverTicks, r.clientTicks);
    }
  });

  test(`${slug}: a different seed gives a different run`, () => {
    const a = playAndReplay(slug, 7, 60 * 30), b = playAndReplay(slug, 8, 60 * 30);
    assert.ok(a.client !== b.client || a.clientTicks !== b.clientTicks);
  });
}

test("gear outside the allowed range is clamped", () => {
  const sim = SOLO_SIMS["neon-asteroid-blitz"];
  const normal = sim.create(5, {}), cheated = sim.create(5, { fire_rate_multiplier: 50 });
  assert.ok(cheated.fireCooldown >= Math.round(8 / 1.15));
  assert.ok(normal.fireCooldown >= cheated.fireCooldown);
});
