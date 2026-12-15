/**
 * Deterministic simulation helpers shared by the browser and the server.
 *
 * The solo ladder games run a fixed 60 Hz simulation driven only by a seed
 * (picked by the server) and a per-tick input bitmask. The browser records the
 * inputs and sends them back; the server replays them and computes the score
 * itself. To make replays identical in every JS engine the simulations use only
 * + - * /, Math.sqrt, Math.floor/abs/min/max and Math.imul — never Math.sin,
 * Math.cos, Math.atan2 or Math.pow, whose last bits differ between browsers.
 */

export const TICK_HZ = 60;
export const TICK_MS = 1000 / TICK_HZ;

/** mulberry32: tiny integer-only PRNG, identical in every engine. */
export function makeRng(seed: number) {
  let a = seed >>> 0;
  return {
    next(): number {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    int(min: number, max: number): number {
      return min + Math.floor(this.next() * (max - min + 1));
    },
    state(): number {
      return a;
    },
  };
}
export type Rng = ReturnType<typeof makeRng>;

/** 64 unit direction vectors built by repeated rotation (no trig at runtime). */
export const DIRS = 64;
export const DIR_X: number[] = [];
export const DIR_Y: number[] = [];
(() => {
  const c = 0.9951847266721969; // cos(2π/64)
  const s = 0.0980171403295606; // sin(2π/64)
  let x = 0;
  let y = -1; // index 0 points "up"
  for (let i = 0; i < DIRS; i++) {
    DIR_X.push(x);
    DIR_Y.push(y);
    const nx = x * c - y * s;
    const ny = x * s + y * c;
    x = nx;
    y = ny;
  }
})();

/** Run-length encoded input log: [mask, count, mask, count, ...]. */
export class InputRecorder {
  private runs: number[] = [];
  push(mask: number) {
    const n = this.runs.length;
    if (n >= 2 && this.runs[n - 2] === mask) this.runs[n - 1]++;
    else this.runs.push(mask, 1);
  }
  get data() {
    return this.runs.slice();
  }
  get ticks() {
    let t = 0;
    for (let i = 1; i < this.runs.length; i += 2) t += this.runs[i];
    return t;
  }
}

export function* expandInputs(runs: number[]): Generator<number> {
  for (let i = 0; i + 1 < runs.length; i += 2) {
    const mask = runs[i] | 0;
    const count = runs[i + 1] | 0;
    for (let k = 0; k < count; k++) yield mask;
  }
}

export interface GearMods {
  /** e.g. { stamina_regen_rate: 1.1 } — only keys a game knows are applied, all clamped. */
  [modifierKey: string]: number;
}

export interface SoloSimulation<S> {
  slug: string;
  /** Hard ceiling on run length (ticks). */
  maxTicks: number;
  create(seed: number, gear: GearMods): S;
  step(state: S, input: number): void;
  isOver(state: S): boolean;
  score(state: S): number;
  tick(state: S): number;
}

export function replay<S>(sim: SoloSimulation<S>, seed: number, gear: GearMods, runs: number[]) {
  const state = sim.create(seed, gear);
  let consumed = 0;
  for (const mask of expandInputs(runs)) {
    if (sim.isOver(state) || consumed >= sim.maxTicks) break;
    sim.step(state, mask);
    consumed++;
  }
  return { state, score: sim.score(state), ticks: sim.tick(state), over: sim.isOver(state) };
}

export function clampGear(value: number | undefined, min: number, max: number, fallback = 1) {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}
