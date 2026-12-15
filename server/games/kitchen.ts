import type { GameFactory, RoomGame } from "../types";

/**
 * Pixel Kitchen Rush: 1–4 player co-op, 3-minute shift. Authoritative on the
 * server at 20 Hz; browsers send movement + button presses only.
 */

export const KITCHEN_MAP = [
  "####TLMB#PPXW###",
  "#..............#",
  "C..............S",
  "C....######....S",
  "#....#....#....#",
  "C....######....S",
  "#..............#",
  "#..............#",
  "################",
];
const W = 16, H = 9;
const SHIFT = 180;
const SPEED = 4.2;
const R = 0.32;
const CHOP_TIME = 2.0;
const COOK_TIME = 6.0;
const BURN_TIME = 8.0;
const EXTINGUISH_TIME = 1.5;

type Kind = "tomato" | "lettuce" | "meat" | "bun";
type IState = "raw" | "chopped" | "cooked" | "burnt";
interface Ingredient { type: "ing"; kind: Kind; state: IState }
interface Plate { type: "plate"; items: Ingredient[] }
type Item = Ingredient | Plate;

interface Tile { ch: string; item: Item | null; progress: number; fire: boolean; cookBy: number; extinguish: number }
interface Chef { id: string; name: string; x: number; y: number; fx: number; fy: number; holding: Item | null; mx: number; my: number; use: boolean; chop: number; slot: number }

const RECIPES: { name: string; needs: string[] }[] = [
  { name: "Garden Salad", needs: ["tomato:chopped", "lettuce:chopped"] },
  { name: "Classic Burger", needs: ["bun:raw", "meat:cooked", "lettuce:chopped"] },
  { name: "Tomato Smash", needs: ["bun:raw", "meat:cooked", "tomato:chopped"] },
];
const CRATES: Record<string, Kind> = { T: "tomato", L: "lettuce", M: "meat", B: "bun" };
const SOLID = new Set(["#", "T", "L", "M", "B", "P", "X", "W", "C", "S"]);
const SPAWNS = [[3, 1.5], [12, 1.5], [3, 7], [12, 7]];

interface Order { id: number; recipe: number; left: number; max: number }

const key = (i: Ingredient) => `${i.kind}:${i.state}`;
const plateable = (i: Ingredient) => ["tomato:chopped", "lettuce:chopped", "meat:cooked", "bun:raw"].includes(key(i));

export const createKitchen: GameFactory = (players, rng) => {
  const tiles: Tile[][] = KITCHEN_MAP.map((row) => [...row].map((ch) => ({ ch, item: null, progress: 0, fire: false, cookBy: 1, extinguish: 0 })));
  const chefs = new Map<string, Chef>();
  players.forEach((p, i) => {
    const [x, y] = SPAWNS[i % SPAWNS.length];
    chefs.set(p.id, { id: p.id, name: p.username, x, y, fx: 0, fy: -1, holding: null, mx: 0, my: 0, use: false, chop: 1 / clampNum(p.gear.cook_speed_multiplier, 1, 1.15), slot: i });
  });
  const gearOf = (id: string) => clampNum(players.find((p) => p.id === id)?.gear.cook_speed_multiplier, 1, 1.15);

  let time = SHIFT;
  let score = 0;
  let served = 0, expired = 0, fires = 0;
  let orderSeq = 0;
  let nextOrder = 0;
  const orders: Order[] = [];
  const toasts: { text: string; age: number }[] = [];
  const toast = (text: string) => { toasts.push({ text, age: 0 }); if (toasts.length > 5) toasts.shift(); };

  const addOrder = () => {
    const patience = 70 - Math.min(25, served * 2);
    orders.push({ id: ++orderSeq, recipe: Math.floor(rng() * RECIPES.length), left: patience, max: patience });
  };
  addOrder(); addOrder();

  function blocked(x: number, y: number) {
    for (const [dx, dy] of [[-R, -R], [R, -R], [-R, R], [R, R]]) {
      const tx = Math.floor(x + dx), ty = Math.floor(y + dy);
      if (tx < 0 || ty < 0 || tx >= W || ty >= H || SOLID.has(tiles[ty][tx].ch)) return true;
    }
    return false;
  }
  function facingTile(c: Chef): Tile | null {
    const tx = Math.floor(c.x + c.fx * 0.75), ty = Math.floor(c.y + c.fy * 0.75);
    if (tx < 0 || ty < 0 || tx >= W || ty >= H) return null;
    const t = tiles[ty][tx];
    return SOLID.has(t.ch) ? t : null;
  }

  function serve(c: Chef, plate: Plate) {
    const have = plate.items.map(key).sort().join("|");
    const idx = orders.findIndex((o) => RECIPES[o.recipe].needs.slice().sort().join("|") === have);
    if (idx < 0) { toast("Wrong dish! The window sent it back."); return false; }
    const o = orders[idx];
    const tip = Math.round(50 * (o.left / o.max));
    score += 100 + tip;
    served++;
    orders.splice(idx, 1);
    toast(`${c.name} served ${RECIPES[o.recipe].name} +${100 + tip}`);
    return true;
  }

  function pick(c: Chef) {
    const t = facingTile(c);
    if (!t) return;
    const h = c.holding;
    if (t.fire) { toast("Put the fire out first (hold E)."); return; }
    if (!h) {
      if (CRATES[t.ch]) c.holding = { type: "ing", kind: CRATES[t.ch], state: "raw" };
      else if (t.ch === "P") c.holding = { type: "plate", items: [] };
      else if (t.item) { c.holding = t.item; t.item = null; t.progress = 0; }
      return;
    }
    if (t.ch === "X") { c.holding = h.type === "plate" ? { type: "plate", items: [] } : null; return; }
    if (t.ch === "W") {
      if (h.type === "plate" && h.items.length && serve(c, h)) c.holding = null;
      return;
    }
    if (h.type === "ing") {
      if (t.item?.type === "plate" && plateable(h) && t.item.items.length < 3) { t.item.items.push(h); c.holding = null; return; }
      if (t.item) return;
      if (t.ch === "S" && !(h.kind === "meat" && (h.state === "raw" || h.state === "cooked"))) { toast("Only meat goes on the stove."); return; }
      if (t.ch === "C" && h.state !== "raw") return;
      if (["#", "C", "S"].includes(t.ch)) { t.item = h; t.progress = h.state === "cooked" ? COOK_TIME : 0; t.cookBy = gearOf(c.id); c.holding = null; }
      return;
    }
    // holding a plate
    if (t.item?.type === "ing" && plateable(t.item) && h.items.length < 3) { h.items.push(t.item); t.item = null; t.progress = 0; return; }
    if (!t.item && t.ch === "#") { t.item = h; c.holding = null; }
  }

  return {
    minRewardSeconds: 150,
    tick(dt) {
      if (time <= 0) return;
      time = Math.max(0, time - dt);
      for (const c of chefs.values()) {
        const len = Math.hypot(c.mx, c.my);
        if (len > 0.15) {
          const nx = c.mx / Math.max(1, len), ny = c.my / Math.max(1, len);
          if (Math.abs(nx) > Math.abs(ny)) { c.fx = Math.sign(nx); c.fy = 0; } else { c.fx = 0; c.fy = Math.sign(ny); }
          const x2 = c.x + nx * SPEED * dt, y2 = c.y + ny * SPEED * dt;
          if (!blocked(x2, c.y)) c.x = x2;
          if (!blocked(c.x, y2)) c.y = y2;
        }
        if (c.use) {
          const t = facingTile(c);
          if (t?.fire) {
            t.extinguish += dt;
            if (t.extinguish >= EXTINGUISH_TIME) { t.fire = false; t.extinguish = 0; t.item = null; t.progress = 0; toast(`${c.name} put out a fire`); }
          } else if (t && t.ch === "C" && t.item?.type === "ing" && t.item.state === "raw" && (t.item.kind === "tomato" || t.item.kind === "lettuce")) {
            t.progress += dt / c.chop;
            if (t.progress >= CHOP_TIME) { t.item.state = "chopped"; t.progress = 0; }
          }
        }
      }
      for (const row of tiles) for (const t of row) {
        if (t.ch !== "S" || t.fire || t.item?.type !== "ing" || t.item.kind !== "meat") continue;
        t.progress += dt * t.cookBy;
        if (t.item.state === "raw" && t.progress >= COOK_TIME) t.item.state = "cooked";
        else if (t.item.state === "cooked" && t.progress >= COOK_TIME + BURN_TIME) {
          t.item.state = "burnt"; t.fire = true; fires++; score = Math.max(0, score - 20); toast("Fire on the stove! Hold E to put it out.");
        }
      }
      for (let i = orders.length - 1; i >= 0; i--) {
        orders[i].left -= dt;
        if (orders[i].left <= 0) { orders.splice(i, 1); expired++; score = Math.max(0, score - 30); toast("A customer walked out. -30"); }
      }
      nextOrder -= dt;
      if (nextOrder <= 0 || orders.length === 0) {
        if (orders.length < 4) addOrder();
        nextOrder = Math.max(10, 22 - served);
      }
      for (const t of toasts) t.age += dt;
      while (toasts.length && toasts[0].age > 4) toasts.shift();
    },
    input(playerId, data) {
      const c = chefs.get(playerId);
      const d = data as { mx?: number; my?: number; use?: boolean; pick?: boolean };
      if (!c || !d || typeof d !== "object" || time <= 0) return;
      if (typeof d.mx === "number" && typeof d.my === "number") { c.mx = clampNum(d.mx, -1, 1, 0); c.my = clampNum(d.my, -1, 1, 0); }
      if (typeof d.use === "boolean") c.use = d.use;
      if (d.pick === true) pick(c);
    },
    snapshot(playerId) {
      return {
        you: playerId, time: Math.ceil(time), score, map: KITCHEN_MAP,
        chefs: [...chefs.values()].map((c) => ({ id: c.id, name: c.name, x: c.x, y: c.y, fx: c.fx, fy: c.fy, holding: c.holding, slot: c.slot })),
        tiles: tiles.flatMap((row, y) => row.map((t, x) => (t.item || t.fire || t.progress ? { x, y, item: t.item, progress: t.progress, fire: t.fire, extinguish: t.extinguish } : null)).filter(Boolean)),
        orders: orders.map((o) => ({ id: o.id, name: RECIPES[o.recipe].name, needs: RECIPES[o.recipe].needs, left: o.left, max: o.max })),
        toasts: toasts.map((t) => t.text), constants: { CHOP_TIME, COOK_TIME, BURN_TIME },
      };
    },
    over: () => time <= 0,
    results() {
      const stars = score >= 600 ? 3 : score >= 300 ? 2 : score >= 100 ? 1 : 0;
      return players.map((p) => ({ playerId: p.id, score, line: `${"★".repeat(stars)}${"☆".repeat(3 - stars)} · ${served} served`, won: stars >= 2, meta: { stars, team: players.length } }));
    },
    summary: () => ({ score, served, expired, fires, stars: score >= 600 ? 3 : score >= 300 ? 2 : score >= 100 ? 1 : 0 }),
    playerLeft(playerId) {
      const c = chefs.get(playerId);
      if (c) { c.mx = 0; c.my = 0; c.use = false; }
    },
  } satisfies RoomGame;
};

function clampNum(v: unknown, min: number, max: number, fallback = 1) {
  return typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
}
