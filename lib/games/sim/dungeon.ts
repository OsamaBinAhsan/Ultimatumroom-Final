import { makeRng, Rng, SoloSimulation, GearMods, clampGear } from "./common";

/** Dungeon Loot Dash — endless platform runner. Deterministic; see common.ts. */

export const DUN_INPUT = { JUMP: 1, SLIDE: 2 } as const;

export const DUN = { W: 1280, H: 720, GROUND: 600, PX: 260, PW: 34, PH: 50, SLIDE_H: 26 } as const;

export type HazardKind = "spike" | "block" | "bat" | "pit";
export interface Hazard { kind: HazardKind; x: number; w: number; y: number; h: number }
export type PickupKind = "coin" | "magnet" | "double";
export interface Pickup { kind: PickupKind; x: number; y: number; taken: boolean }
export type DunEvent = { type: "coin"; x: number; y: number } | { type: "power"; kind: PickupKind } | { type: "jump" } | { type: "dead" };

export interface DunState {
  rng: Rng;
  tick: number;
  over: boolean;
  distance: number;
  speed: number;
  coins: number;
  coinScore: number;
  py: number; // player feet y
  vy: number;
  grounded: boolean;
  coyote: number;
  sliding: boolean;
  jumpHeld: boolean;
  magnet: number;
  double: number;
  magnetDuration: number;
  hazards: Hazard[];
  pickups: Pickup[];
  nextSpawn: number;
  events: DunEvent[];
}

const MAX_TICKS = 60 * 60 * 15;

function overPit(s: DunState, worldX: number) {
  for (const h of s.hazards) if (h.kind === "pit" && worldX > h.x + 6 && worldX < h.x + h.w - 6) return true;
  return false;
}

function coinArc(s: DunState, x: number, n: number, high: boolean) {
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const lift = high ? 4 * t * (1 - t) * 150 : 0;
    s.pickups.push({ kind: "coin", x: x + i * 42, y: DUN.GROUND - 40 - lift, taken: false });
  }
}

function generate(s: DunState) {
  const horizon = s.distance + DUN.W + 500;
  while (s.nextSpawn < horizon) {
    const x = s.nextSpawn;
    const roll = s.rng.next();
    const diff = Math.min(1, s.distance / 40000);
    let width = 0;
    if (roll < 0.26) {
      s.hazards.push({ kind: "spike", x, w: 44, y: DUN.GROUND - 28, h: 28 });
      coinArc(s, x - 60, 5, true);
      width = 44;
    } else if (roll < 0.44) {
      const w = 110 + Math.floor(s.rng.next() * (70 + 90 * diff));
      s.hazards.push({ kind: "pit", x, w, y: DUN.GROUND, h: DUN.H - DUN.GROUND });
      coinArc(s, x + w / 2 - 84, 5, true);
      width = w;
    } else if (roll < 0.62) {
      s.hazards.push({ kind: "bat", x, w: 46, y: DUN.GROUND - 78, h: 30 });
      coinArc(s, x - 20, 3, false);
      width = 46;
    } else if (roll < 0.78) {
      s.hazards.push({ kind: "block", x, w: 48, y: DUN.GROUND - 62, h: 62 });
      coinArc(s, x - 70, 5, true);
      width = 48;
    } else if (roll < 0.86) {
      const kind: PickupKind = s.rng.next() < 0.5 ? "magnet" : "double";
      s.pickups.push({ kind, x, y: DUN.GROUND - 70, taken: false });
      width = 30;
    } else {
      coinArc(s, x, 6, false);
      width = 6 * 42;
    }
    // Reaction gap scales with speed so every obstacle stays clearable.
    const gapTicks = 42 + Math.floor(s.rng.next() * (48 - 18 * diff));
    s.nextSpawn = x + width + s.speed * gapTicks;
  }
  // Drop what scrolled away.
  const cutoff = s.distance - 200;
  s.hazards = s.hazards.filter((h) => h.x + h.w > cutoff);
  s.pickups = s.pickups.filter((p) => p.x > cutoff && !p.taken);
}

export const dungeonSim: SoloSimulation<DunState> = {
  slug: "dungeon-loot-dash",
  maxTicks: MAX_TICKS,
  create(seed: number, gear: GearMods) {
    const s: DunState = {
      rng: makeRng(seed), tick: 0, over: false, distance: 0, speed: 7, coins: 0, coinScore: 0,
      py: DUN.GROUND, vy: 0, grounded: true, coyote: 0, sliding: false, jumpHeld: false,
      magnet: 0, double: 0, magnetDuration: Math.round(480 * clampGear(gear.magnet_duration_multiplier, 1, 1.2)),
      hazards: [], pickups: [], nextSpawn: 1400, events: [],
    };
    generate(s);
    return s;
  },
  step(s, input) {
    s.events = [];
    if (s.over) return;
    s.tick++;
    s.speed = Math.min(18, 7 + s.distance / 2600);
    s.distance += s.speed;
    const worldX = s.distance + DUN.PX;

    const jump = (input & DUN_INPUT.JUMP) !== 0;
    s.sliding = (input & DUN_INPUT.SLIDE) !== 0 && s.grounded;

    if (s.grounded) s.coyote = 6;
    else if (s.coyote > 0) s.coyote--;
    if (jump && !s.jumpHeld && s.coyote > 0) {
      s.vy = -16.5;
      s.grounded = false;
      s.coyote = 0;
      s.events.push({ type: "jump" });
    }
    if (!jump && s.vy < -6) s.vy = -6; // variable jump height
    s.jumpHeld = jump;

    s.vy += 0.9;
    s.py += s.vy;
    const pit = overPit(s, worldX);
    if (!pit && s.py >= DUN.GROUND && s.vy >= 0 && s.py - s.vy <= DUN.GROUND + 1) {
      s.py = DUN.GROUND;
      s.vy = 0;
      s.grounded = true;
    } else {
      s.grounded = false;
    }
    if (s.py > DUN.H + 80) { s.over = true; s.events.push({ type: "dead" }); return; }

    // collisions
    const ph = s.sliding ? DUN.SLIDE_H : DUN.PH;
    const left = worldX - DUN.PW / 2 + 4, right = worldX + DUN.PW / 2 - 4, top = s.py - ph + 4, bottom = s.py - 2;
    for (const h of s.hazards) {
      if (h.kind === "pit") continue;
      if (right > h.x + 4 && left < h.x + h.w - 4 && bottom > h.y + 4 && top < h.y + h.h - 2) {
        s.over = true;
        s.events.push({ type: "dead" });
        return;
      }
    }

    if (s.magnet > 0) s.magnet--;
    if (s.double > 0) s.double--;
    const cy = s.py - ph / 2;
    for (const p of s.pickups) {
      if (p.taken) continue;
      if (p.kind === "coin" && s.magnet > 0) {
        const dx = worldX - p.x, dy = cy - p.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 260 * 260) {
          const d = Math.sqrt(d2) || 1;
          p.x += (dx / d) * 14;
          p.y += (dy / d) * 14;
        }
      }
      const dx = worldX - p.x, dy = cy - p.y;
      if (dx * dx + dy * dy < 34 * 34) {
        p.taken = true;
        if (p.kind === "coin") {
          s.coins++;
          s.coinScore += s.double > 0 ? 50 : 25;
          s.events.push({ type: "coin", x: p.x, y: p.y });
        } else {
          if (p.kind === "magnet") s.magnet = s.magnetDuration;
          else s.double = 600;
          s.events.push({ type: "power", kind: p.kind });
        }
      }
    }
    generate(s);
    if (s.tick >= MAX_TICKS) s.over = true;
  },
  isOver: (s) => s.over,
  score: (s) => Math.floor(s.distance / 10) + s.coinScore,
  tick: (s) => s.tick,
};
