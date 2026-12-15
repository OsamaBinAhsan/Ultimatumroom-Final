import { makeRng, Rng, DIR_X, DIR_Y, DIRS, SoloSimulation, GearMods, clampGear } from "./common";

/** Neon Asteroid Blitz — inertia vector shooter. Deterministic; see common.ts. */

export const AST_INPUT = { LEFT: 1, RIGHT: 2, THRUST: 4, FIRE: 8 } as const;

export interface Missile { active: boolean; x: number; y: number; vx: number; vy: number; life: number }
export interface Rock { x: number; y: number; vx: number; vy: number; r: number; size: 1 | 2 | 3; spin: number; shape: number }
export type AstEvent = { type: "boom"; x: number; y: number; size: number } | { type: "fire" } | { type: "shipLost"; x: number; y: number } | { type: "level"; level: number };

export interface AstState {
  rng: Rng;
  tick: number;
  score: number;
  lives: number;
  level: number;
  width: number;
  height: number;
  over: boolean;
  ship: { x: number; y: number; vx: number; vy: number; dir: number; invuln: number; cooldown: number; alive: boolean; respawn: number; thrusting: boolean };
  missiles: Missile[];
  rocks: Rock[];
  nextWaveIn: number;
  fireCooldown: number;
  events: AstEvent[];
}

const MISSILE_POOL = 24;
const MAX_TICKS = 60 * 60 * 20;
const SIZE_R = [0, 14, 26, 46];
const SIZE_SCORE = [0, 100, 50, 20];

function worldFor(level: number) {
  // Level 10+ expands the playfield (renderer zooms out to fit).
  return level >= 10 ? { width: 1600, height: 900 } : { width: 1280, height: 720 };
}

function spawnWave(s: AstState) {
  const count = Math.min(3 + s.level, 14);
  const speed = 0.8 + s.level * 0.15;
  for (let i = 0; i < count; i++) {
    // spawn on the edges, away from the ship
    let x = 0, y = 0;
    for (let tries = 0; tries < 10; tries++) {
      const edge = s.rng.int(0, 3);
      x = edge === 0 ? 0 : edge === 1 ? s.width : s.rng.next() * s.width;
      y = edge === 2 ? 0 : edge === 3 ? s.height : s.rng.next() * s.height;
      const dx = x - s.ship.x, dy = y - s.ship.y;
      if (dx * dx + dy * dy > 250 * 250) break;
    }
    const d = s.rng.int(0, DIRS - 1);
    const v = speed * (0.6 + s.rng.next() * 0.8);
    s.rocks.push({ x, y, vx: DIR_X[d] * v, vy: DIR_Y[d] * v, r: SIZE_R[3], size: 3, spin: s.rng.next() * 0.04 - 0.02, shape: s.rng.int(0, 9999) });
  }
}

function wrap(s: AstState, o: { x: number; y: number }) {
  if (o.x < 0) o.x += s.width; else if (o.x >= s.width) o.x -= s.width;
  if (o.y < 0) o.y += s.height; else if (o.y >= s.height) o.y -= s.height;
}

export const asteroidsSim: SoloSimulation<AstState> = {
  slug: "neon-asteroid-blitz",
  maxTicks: MAX_TICKS,
  create(seed: number, gear: GearMods) {
    const rng = makeRng(seed);
    const fireRate = clampGear(gear.fire_rate_multiplier, 1, 1.15);
    const w = worldFor(1);
    const s: AstState = {
      rng, tick: 0, score: 0, lives: 3, level: 1, width: w.width, height: w.height, over: false,
      ship: { x: w.width / 2, y: w.height / 2, vx: 0, vy: 0, dir: 0, invuln: 120, cooldown: 0, alive: true, respawn: 0, thrusting: false },
      missiles: Array.from({ length: MISSILE_POOL }, () => ({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0 })),
      rocks: [], nextWaveIn: 0, fireCooldown: Math.round(8 / fireRate), events: [],
    };
    spawnWave(s);
    return s;
  },
  step(s, input) {
    s.events = [];
    if (s.over) return;
    s.tick++;
    const ship = s.ship;

    // ship
    if (ship.alive) {
      if (input & AST_INPUT.LEFT) ship.dir = (ship.dir + DIRS - 1) % DIRS;
      if (input & AST_INPUT.RIGHT) ship.dir = (ship.dir + 1) % DIRS;
      ship.thrusting = (input & AST_INPUT.THRUST) !== 0;
      if (ship.thrusting) {
        ship.vx += DIR_X[ship.dir] * 0.14;
        ship.vy += DIR_Y[ship.dir] * 0.14;
      }
      ship.vx *= 0.991;
      ship.vy *= 0.991;
      const sp = Math.sqrt(ship.vx * ship.vx + ship.vy * ship.vy);
      if (sp > 7.5) { ship.vx = (ship.vx / sp) * 7.5; ship.vy = (ship.vy / sp) * 7.5; }
      ship.x += ship.vx;
      ship.y += ship.vy;
      wrap(s, ship);
      if (ship.invuln > 0) ship.invuln--;
      if (ship.cooldown > 0) ship.cooldown--;
      if (input & AST_INPUT.FIRE && ship.cooldown === 0) {
        const m = s.missiles.find((mm) => !mm.active);
        if (m) {
          m.active = true;
          m.x = ship.x + DIR_X[ship.dir] * 16; // nose
          m.y = ship.y + DIR_Y[ship.dir] * 16;
          m.vx = ship.vx + DIR_X[ship.dir] * 10;
          m.vy = ship.vy + DIR_Y[ship.dir] * 10;
          m.life = 62;
          ship.cooldown = s.fireCooldown;
          s.events.push({ type: "fire" });
        }
      }
    } else if (--ship.respawn <= 0) {
      if (s.lives <= 0) { s.over = true; return; }
      Object.assign(ship, { x: s.width / 2, y: s.height / 2, vx: 0, vy: 0, dir: 0, invuln: 150, alive: true, thrusting: false });
    }

    // missiles
    for (const m of s.missiles) {
      if (!m.active) continue;
      m.x += m.vx; m.y += m.vy; wrap(s, m);
      if (--m.life <= 0) m.active = false;
    }

    // rocks
    for (const r of s.rocks) { r.x += r.vx; r.y += r.vy; wrap(s, r); }

    // missile x rock
    const spawned: Rock[] = [];
    for (const m of s.missiles) {
      if (!m.active) continue;
      for (let i = 0; i < s.rocks.length; i++) {
        const r = s.rocks[i];
        const dx = m.x - r.x, dy = m.y - r.y;
        if (dx * dx + dy * dy < r.r * r.r) {
          m.active = false;
          s.score += SIZE_SCORE[r.size];
          s.events.push({ type: "boom", x: r.x, y: r.y, size: r.size });
          if (r.size > 1) {
            const ns = (r.size - 1) as 1 | 2;
            for (let k = 0; k < 2; k++) {
              const d = s.rng.int(0, DIRS - 1);
              const v = 1.2 + s.level * 0.12 + s.rng.next() * 1.2;
              spawned.push({ x: r.x, y: r.y, vx: DIR_X[d] * v, vy: DIR_Y[d] * v, r: SIZE_R[ns], size: ns, spin: s.rng.next() * 0.06 - 0.03, shape: s.rng.int(0, 9999) });
            }
          }
          s.rocks.splice(i, 1);
          break;
        }
      }
    }
    s.rocks.push(...spawned);

    // ship x rock
    if (ship.alive && ship.invuln === 0) {
      for (const r of s.rocks) {
        const dx = ship.x - r.x, dy = ship.y - r.y, rr = r.r + 11;
        if (dx * dx + dy * dy < rr * rr) {
          ship.alive = false;
          ship.respawn = 90;
          s.lives--;
          s.events.push({ type: "shipLost", x: ship.x, y: ship.y });
          break;
        }
      }
    }

    // waves
    if (s.rocks.length === 0) {
      if (s.nextWaveIn === 0) s.nextWaveIn = 75;
      else if (--s.nextWaveIn === 0) {
        s.level++;
        s.score += 250 * (s.level - 1); // wave clear bonus
        const w = worldFor(s.level);
        s.width = w.width; s.height = w.height;
        s.events.push({ type: "level", level: s.level });
        spawnWave(s);
      }
    }
    if (s.tick >= MAX_TICKS) s.over = true;
  },
  isOver: (s) => s.over,
  score: (s) => s.score,
  tick: (s) => s.tick,
};
