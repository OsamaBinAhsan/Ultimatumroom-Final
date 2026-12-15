import type { GameFactory, RoomGame } from "../types";

/**
 * The Architect & The Rat: 1 Architect vs up to 4 Rats. Build phase (Architect
 * spends a $1,500 budget), then a run phase where Rats race through fog to the
 * Gold Exit. The first Rat out wears the crown (becomes Architect) next round.
 */

export const AR = { W: 24, H: 14, BUDGET: 1500, BUILD: 30, RUN: 60, BREAK: 5, ROUNDS: 3, FOG: 3.6 } as const;
export const TRAPS = {
  wall: { cost: 50, label: "Wall" },
  spike: { cost: 120, label: "Spikes" },
  decoy: { cost: 150, label: "Decoy exit" },
  mine: { cost: 200, label: "Mine" },
} as const;
export type TrapKind = keyof typeof TRAPS;

interface Trap { x: number; y: number; kind: TrapKind; armed: boolean }
interface Rat { id: string; name: string; x: number; y: number; mx: number; my: number; stun: number; escaped: boolean; escapedAt: number; hits: number }

const SPEED = 4.6;
const R = 0.3;

export const createArchitect: GameFactory = (players, rng) => {
  const totals = new Map(players.map((p) => [p.id, 0]));
  const names = new Map(players.map((p) => [p.id, p.username]));
  const active = new Set(players.map((p) => p.id));
  const rounds = Math.min(AR.ROUNDS, Math.max(2, players.length));
  let round = 0;
  let phase: "BUILD" | "RUN" | "BREAK" | "DONE" = "BUILD";
  let timer = 0;
  let architect = players[Math.floor(rng() * players.length)].id;
  let crown: string | null = null;
  let budget = 0;
  let traps: Trap[] = [];
  let rats: Rat[] = [];
  let exit = { x: AR.W - 2, y: 7 };
  let lastNote = "";
  const roundLog: string[] = [];

  const wallAt = (x: number, y: number) => x < 0 || y < 0 || x >= AR.W || y >= AR.H || x === 0 || y === 0 || x === AR.W - 1 || y === AR.H - 1 || traps.some((t) => t.kind === "wall" && t.x === x && t.y === y);

  function pathExists(extraWall?: { x: number; y: number }) {
    const seen = new Set<number>();
    const q: [number, number][] = [];
    for (let y = 1; y < AR.H - 1; y++) { q.push([1, y]); seen.add(y * AR.W + 1); }
    while (q.length) {
      const [x, y] = q.shift()!;
      if (x === exit.x && y === exit.y) return true;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, k = ny * AR.W + nx;
        if (seen.has(k) || wallAt(nx, ny) || (extraWall && extraWall.x === nx && extraWall.y === ny)) continue;
        seen.add(k);
        q.push([nx, ny]);
      }
    }
    return false;
  }

  function startRound() {
    round++;
    if (crown && active.has(crown)) architect = crown;
    else if (round > 1) {
      const ids = players.map((p) => p.id).filter((id) => active.has(id));
      architect = ids[(ids.indexOf(architect) + 1) % ids.length] ?? architect;
    }
    crown = null;
    phase = "BUILD";
    timer = AR.BUILD;
    budget = AR.BUDGET;
    traps = [];
    exit = { x: AR.W - 2, y: 1 + Math.floor(rng() * (AR.H - 2)) };
    const ratIds = players.filter((p) => p.id !== architect && active.has(p.id));
    rats = ratIds.map((p, i) => ({ id: p.id, name: p.username, x: 1.5, y: 2.5 + i * ((AR.H - 5) / Math.max(1, ratIds.length - 1 || 1)), mx: 0, my: 0, stun: 0, escaped: false, escapedAt: 0, hits: 0 }));
    lastNote = `Round ${round}: ${names.get(architect)} is the Architect.`;
  }
  startRound();

  function blocked(x: number, y: number) {
    for (const [dx, dy] of [[-R, -R], [R, -R], [-R, R], [R, R]]) if (wallAt(Math.floor(x + dx), Math.floor(y + dy))) return true;
    return false;
  }

  function endRun() {
    const caught = rats.filter((r) => !r.escaped).length;
    const triggered = traps.filter((t) => !t.armed).length;
    totals.set(architect, (totals.get(architect) ?? 0) + caught * 150 + triggered * 40);
    roundLog.push(`Round ${round}: ${rats.filter((r) => r.escaped).map((r) => r.name).join(", ") || "nobody"} escaped from ${names.get(architect)}'s maze.`);
    phase = round >= rounds ? "DONE" : "BREAK";
    timer = AR.BREAK;
    lastNote = crown ? `${names.get(crown)} escaped first and takes the crown.` : "Nobody escaped. The Architect keeps building.";
  }

  return {
    minRewardSeconds: 90,
    tick(dt) {
      if (phase === "DONE") return;
      timer -= dt;
      if (phase === "BUILD") { if (timer <= 0) { phase = "RUN"; timer = AR.RUN; lastNote = "Run!"; } return; }
      if (phase === "BREAK") { if (timer <= 0) startRound(); return; }
      for (const r of rats) {
        if (r.escaped || !active.has(r.id)) continue;
        if (r.stun > 0) { r.stun -= dt; continue; }
        const len = Math.hypot(r.mx, r.my);
        if (len > 0.15) {
          const nx = r.mx / Math.max(1, len), ny = r.my / Math.max(1, len);
          const x2 = r.x + nx * SPEED * dt, y2 = r.y + ny * SPEED * dt;
          if (!blocked(x2, r.y)) r.x = x2;
          if (!blocked(r.x, y2)) r.y = y2;
        }
        const tx = Math.floor(r.x), ty = Math.floor(r.y);
        if (tx === exit.x && ty === exit.y) {
          r.escaped = true;
          r.escapedAt = timer;
          if (!crown) crown = r.id;
          totals.set(r.id, (totals.get(r.id) ?? 0) + 500 + Math.round(timer * 5));
          lastNote = `${r.name} escaped!`;
          continue;
        }
        const trap = traps.find((t) => t.armed && t.x === tx && t.y === ty && t.kind !== "wall");
        if (trap) {
          r.hits++;
          if (trap.kind === "spike") { r.x = 1.5; r.stun = 1; trap.armed = false; lastNote = `${r.name} hit spikes and was sent back.`; }
          if (trap.kind === "decoy") { r.x = 1.5; trap.armed = false; lastNote = `${r.name} took a decoy exit.`; }
          if (trap.kind === "mine") { r.stun = 3; trap.armed = false; lastNote = `${r.name} stepped on a mine.`; }
        }
      }
      if (timer <= 0 || rats.every((r) => r.escaped || !active.has(r.id))) endRun();
    },
    input(playerId, data) {
      const d = data as { kind?: string; x?: number; y?: number; trap?: TrapKind; mx?: number; my?: number };
      if (!d || typeof d !== "object") return;
      if (playerId === architect && phase === "BUILD" && Number.isInteger(d.x) && Number.isInteger(d.y)) {
        const x = d.x!, y = d.y!;
        if (x < 3 || y < 1 || x >= AR.W - 1 || y >= AR.H - 1 || (x === exit.x && y === exit.y)) return;
        const existing = traps.findIndex((t) => t.x === x && t.y === y);
        if (d.kind === "remove") {
          if (existing >= 0) { budget += TRAPS[traps[existing].kind].cost; traps.splice(existing, 1); }
          return;
        }
        if (d.kind !== "place" || !d.trap || !(d.trap in TRAPS) || existing >= 0) return;
        const cost = TRAPS[d.trap].cost;
        if (cost > budget) { lastNote = "Not enough budget."; return; }
        if (d.trap === "wall" && !pathExists({ x, y })) { lastNote = "That wall would seal the exit. Rats need a way out."; return; }
        traps.push({ x, y, kind: d.trap, armed: true });
        budget -= cost;
        return;
      }
      const rat = rats.find((r) => r.id === playerId);
      if (rat && typeof d.mx === "number" && typeof d.my === "number") {
        rat.mx = Math.max(-1, Math.min(1, d.mx));
        rat.my = Math.max(-1, Math.min(1, d.my));
      }
    },
    snapshot(playerId) {
      const isArch = playerId === architect;
      const me = rats.find((r) => r.id === playerId);
      const reveal0 = phase === "BREAK" || phase === "DONE";
      // Rats see nothing of the maze while it is being built, then only what is near them.
      const sees = (x: number, y: number) => isArch || reveal0 || (phase === "RUN" && !!me && Math.hypot(x + 0.5 - me.x, y + 0.5 - me.y) <= AR.FOG);
      const reveal = phase === "BREAK" || phase === "DONE";
      return {
        you: playerId, role: isArch ? "ARCHITECT" : "RAT", phase, round, rounds, timer: Math.max(0, Math.ceil(timer)), budget,
        architect: { id: architect, name: names.get(architect) }, size: { w: AR.W, h: AR.H }, fog: isArch || reveal ? null : AR.FOG,
        // Rats can't tell a decoy from the Gold Exit until they step on it.
        exits: [exit, ...traps.filter((t) => t.kind === "decoy" && t.armed)].filter((e) => reveal || isArch || sees(e.x, e.y)).map((e) => ({ x: e.x, y: e.y, real: isArch || reveal ? !("kind" in e) : undefined })),
        traps: traps.filter((t) => t.kind !== "decoy" && (isArch || reveal || (t.kind === "wall" && sees(t.x, t.y)) || (t.kind === "spike" && t.armed && sees(t.x, t.y)))).map((t) => ({ x: t.x, y: t.y, kind: t.kind, armed: t.armed })),
        rats: rats.filter((r) => isArch || reveal || r.id === playerId || sees(Math.floor(r.x), Math.floor(r.y))).map((r) => ({ id: r.id, name: r.name, x: r.x, y: r.y, stun: r.stun > 0, escaped: r.escaped })),
        scores: players.map((p) => ({ id: p.id, name: p.username, score: totals.get(p.id) ?? 0 })),
        note: lastNote, crown, log: roundLog,
      };
    },
    over: () => phase === "DONE" || active.size < 2,
    results() {
      const best = Math.max(...[...totals.values()]);
      return players.map((p) => ({ playerId: p.id, score: totals.get(p.id) ?? 0, line: `${totals.get(p.id) ?? 0} pts`, won: (totals.get(p.id) ?? 0) === best && best > 0 }));
    },
    summary: () => ({ log: roundLog }),
    playerLeft(playerId) {
      active.delete(playerId);
      if (playerId === architect && phase !== "DONE") { endRun(); }
    },
  } satisfies RoomGame;
};
