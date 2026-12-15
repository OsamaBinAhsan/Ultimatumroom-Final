import { makeRng, Rng, SoloSimulation, GearMods, clampGear } from "./common";

/** Cyber Slicer 2099 — pseudo-3D rhythm blade game. Deterministic; see common.ts. */

export const LANES = 4;
export const SLICER_BPM = 128;
export const TICKS_PER_BEAT = (60 / SLICER_BPM) * 60; // 28.125
export const WINDOW = { PERFECT: 3, GREAT: 5, GOOD: 7 } as const;
export const LEAD_IN_TICKS = 180;

export interface Note { lane: number; t: number; judged: boolean; result: "" | "perfect" | "great" | "good" | "miss" }
export type SliceEvent = { type: "hit"; lane: number; result: "perfect" | "great" | "good" } | { type: "miss"; lane: number } | { type: "whiff"; lane: number };

export interface SliceState {
  rng: Rng;
  tick: number;
  over: boolean;
  cleared: boolean;
  notes: Note[];
  cursor: number; // first note that may still be unjudged
  prevInput: number;
  score: number;
  combo: number;
  maxCombo: number;
  energy: number;
  regen: number;
  counts: { perfect: number; great: number; good: number; miss: number };
  endTick: number;
  events: SliceEvent[];
}

const BARS = 48; // ~90 seconds at 128 BPM

function buildChart(rng: Rng): Note[] {
  const notes: Note[] = [];
  const eighth = TICKS_PER_BEAT / 2;
  let lastLane = 0;
  for (let bar = 0; bar < BARS; bar++) {
    const intensity = Math.min(1, 0.25 + bar / BARS);
    for (let step = 0; step < 8; step++) {
      const onBeat = step % 2 === 0;
      const p = onBeat ? 0.55 + 0.4 * intensity : 0.12 + 0.5 * intensity * intensity;
      if (rng.next() > p) continue;
      const t = LEAD_IN_TICKS + (bar * 8 + step) * eighth;
      let lane = rng.int(0, LANES - 1);
      if (lane === lastLane && rng.next() < 0.5) lane = (lane + 1 + rng.int(0, 2)) % LANES;
      lastLane = lane;
      notes.push({ lane, t, judged: false, result: "" });
      if (onBeat && intensity > 0.6 && rng.next() < 0.18) {
        notes.push({ lane: (lane + 2) % LANES, t, judged: false, result: "" }); // chord
      }
    }
  }
  return notes;
}

export function comboMultiplier(combo: number) {
  return Math.min(4, 1 + Math.floor(combo / 10));
}

export const slicerSim: SoloSimulation<SliceState> = {
  slug: "cyber-slicer-2099",
  maxTicks: 60 * 60 * 3,
  create(seed: number, gear: GearMods) {
    const rng = makeRng(seed);
    const notes = buildChart(rng);
    const last = notes.length ? notes[notes.length - 1].t : LEAD_IN_TICKS;
    return {
      rng, tick: 0, over: false, cleared: false, notes, cursor: 0, prevInput: 0, score: 0, combo: 0, maxCombo: 0,
      energy: 100, regen: 2 * clampGear(gear.energy_regen_multiplier, 1, 1.15),
      counts: { perfect: 0, great: 0, good: 0, miss: 0 }, endTick: Math.ceil(last) + 90, events: [],
    };
  },
  step(s, input) {
    s.events = [];
    if (s.over) return;
    s.tick++;
    const pressed = input & ~s.prevInput;
    s.prevInput = input;

    for (let lane = 0; lane < LANES; lane++) {
      if (!(pressed & (1 << lane))) continue;
      let best: Note | null = null;
      let bestDt = Infinity;
      for (let i = s.cursor; i < s.notes.length; i++) {
        const n = s.notes[i];
        if (n.t - s.tick > WINDOW.GOOD) break;
        if (n.judged || n.lane !== lane) continue;
        const dt = Math.abs(n.t - s.tick);
        if (dt <= WINDOW.GOOD && dt < bestDt) { best = n; bestDt = dt; }
      }
      if (best) {
        const result = bestDt <= WINDOW.PERFECT ? "perfect" : bestDt <= WINDOW.GREAT ? "great" : "good";
        best.judged = true;
        best.result = result;
        s.counts[result]++;
        s.combo++;
        if (s.combo > s.maxCombo) s.maxCombo = s.combo;
        const base = result === "perfect" ? 300 : result === "great" ? 200 : 100;
        s.score += base * comboMultiplier(s.combo);
        s.energy = Math.min(100, s.energy + s.regen);
        s.events.push({ type: "hit", lane, result });
      } else {
        // Mashing breaks the combo and costs energy.
        s.combo = 0;
        s.energy -= 3;
        s.events.push({ type: "whiff", lane });
      }
    }

    // misses
    while (s.cursor < s.notes.length) {
      const n = s.notes[s.cursor];
      if (n.judged) { s.cursor++; continue; }
      if (s.tick - n.t > WINDOW.GOOD) {
        n.judged = true;
        n.result = "miss";
        s.counts.miss++;
        s.combo = 0;
        s.energy -= 8;
        s.events.push({ type: "miss", lane: n.lane });
        s.cursor++;
      } else break;
    }

    if (s.energy <= 0) { s.energy = 0; s.over = true; return; }
    if (s.tick >= s.endTick) {
      s.over = true;
      s.cleared = true;
      s.score += 5000 + s.maxCombo * 20; // song clear bonus
    }
  },
  isOver: (s) => s.over,
  score: (s) => s.score,
  tick: (s) => s.tick,
};
