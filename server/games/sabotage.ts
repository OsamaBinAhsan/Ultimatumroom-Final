import type { GameFactory, RoomGame } from "../types";

/**
 * Sabotage Circuit: 3–8 players keep a reactor alive by typing override codes
 * into six panels. Each code is shown to only one player, so the crew has to
 * talk (room chat). Hidden Saboteurs see codes too and can lie, enter wrong
 * codes, or secretly surge a panel. Votes eject suspects. The full telemetry
 * log (who typed what, where) is revealed when the game ends.
 */

const PANELS = 6;
const DURATION = 240;
const VOTE_TIME = 25;
const DECAY = 0.45;
const SURGE_COOLDOWN = 20;

interface Agent { id: string; name: string; saboteur: boolean; alive: boolean; correct: number; surges: number; calledVote: boolean; surgeReady: number }
interface Panel { code: string; viewer: string; status: "ok" | "fault"; lastEvent: string }

export const createSabotage: GameFactory = (players, rng) => {
  const ids = players.map((p) => p.id);
  const sabCount = players.length >= 6 ? 2 : 1;
  const shuffled = ids.slice().sort(() => rng() - 0.5);
  const agents = new Map<string, Agent>(players.map((p) => [p.id, { id: p.id, name: p.username, saboteur: shuffled.slice(0, sabCount).includes(p.id), alive: true, correct: 0, surges: 0, calledVote: false, surgeReady: 0 }]));
  const code = () => String(100 + Math.floor(rng() * 900));
  const randomViewer = (except?: string) => {
    const alive = [...agents.values()].filter((a) => a.alive && a.id !== except);
    return (alive[Math.floor(rng() * alive.length)] ?? [...agents.values()][0]).id;
  };
  const panels: Panel[] = Array.from({ length: PANELS }, () => ({ code: code(), viewer: randomViewer(), status: "ok", lastEvent: "" }));
  const telemetry: { t: number; who: string; panel: number; action: string; ok: boolean }[] = [];
  const feed: string[] = [];

  let stability = 100;
  let elapsed = 0;
  let phase: "PLAY" | "VOTE" | "DONE" = "PLAY";
  let voteTimer = 0;
  let caller = "";
  const votes = new Map<string, string>(); // voter → target id or "skip"
  let winner: "CREW" | "SABOTEURS" | null = null;
  let reason = "";

  const alive = () => [...agents.values()].filter((a) => a.alive);
  const post = (s: string) => { feed.push(s); if (feed.length > 8) feed.shift(); };

  function checkWin() {
    const a = alive();
    const sabs = a.filter((x) => x.saboteur).length;
    if (sabs === 0) { winner = "CREW"; reason = "Every Saboteur was ejected."; }
    else if (sabs >= a.length - sabs) { winner = "SABOTEURS"; reason = "Saboteurs now match the crew."; }
    else if (stability <= 0) { winner = "SABOTEURS"; reason = "The reactor melted down."; }
    else if (elapsed >= DURATION) { winner = "CREW"; reason = "The reactor held until the shift ended."; }
    if (winner) phase = "DONE";
  }

  function resolveVote() {
    const tally = new Map<string, number>();
    for (const v of votes.values()) tally.set(v, (tally.get(v) ?? 0) + 1);
    let top = "skip", topN = 0, tie = false;
    for (const [k, n] of tally) { if (n > topN) { top = k; topN = n; tie = false; } else if (n === topN) tie = true; }
    if (top !== "skip" && !tie && agents.get(top)?.alive) {
      const a = agents.get(top)!;
      a.alive = false;
      post(`${a.name} was ejected. They were ${a.saboteur ? "a Saboteur" : "crew"}.`);
      for (const p of panels) if (p.viewer === a.id) p.viewer = randomViewer();
    } else post("The vote ended with no ejection.");
    votes.clear();
    phase = "PLAY";
    checkWin();
  }

  return {
    minRewardSeconds: 60,
    tick(dt) {
      if (phase === "DONE") return;
      if (phase === "VOTE") {
        voteTimer -= dt;
        if (voteTimer <= 0 || votes.size >= alive().length) resolveVote();
        return;
      }
      elapsed += dt;
      stability = Math.max(0, stability - DECAY * dt * (1 + panels.filter((p) => p.status === "fault").length * 0.25));
      for (const a of agents.values()) if (a.surgeReady > 0) a.surgeReady -= dt;
      checkWin();
    },
    input(playerId, data) {
      const a = agents.get(playerId);
      const d = data as { kind?: string; panel?: number; code?: string; target?: string };
      if (!a || !a.alive || !d || typeof d !== "object" || phase === "DONE") return;
      if (phase === "VOTE") {
        if (d.kind === "vote" && typeof d.target === "string" && (d.target === "skip" || agents.get(d.target)?.alive)) votes.set(playerId, d.target);
        return;
      }
      if (d.kind === "callVote") {
        if (a.calledVote) return;
        a.calledVote = true;
        phase = "VOTE";
        voteTimer = VOTE_TIME;
        caller = a.name;
        post(`${a.name} called a vote.`);
        return;
      }
      const i = Number(d.panel);
      if (!Number.isInteger(i) || i < 0 || i >= PANELS) return;
      const p = panels[i];
      if (d.kind === "enter" && typeof d.code === "string" && /^\d{3}$/.test(d.code)) {
        const ok = d.code === p.code;
        telemetry.push({ t: Math.round(elapsed), who: a.name, panel: i + 1, action: `entered ${d.code}`, ok });
        if (ok) {
          stability = Math.min(100, stability + 8);
          a.correct++;
          p.status = "ok";
          p.code = code();
          p.viewer = randomViewer(p.viewer);
          p.lastEvent = "stabilised";
          post(`Panel ${i + 1} stabilised.`);
        } else {
          stability = Math.max(0, stability - 6);
          p.status = "fault";
          p.lastEvent = "wrong code";
          post(`Panel ${i + 1}: wrong code entered.`);
        }
        checkWin();
      } else if (d.kind === "surge" && a.saboteur && a.surgeReady <= 0) {
        stability = Math.max(0, stability - 10);
        p.status = "fault";
        p.lastEvent = "power surge";
        a.surges++;
        a.surgeReady = SURGE_COOLDOWN;
        telemetry.push({ t: Math.round(elapsed), who: a.name, panel: i + 1, action: "surge", ok: false });
        post(`Power surge at panel ${i + 1}!`);
        checkWin();
      }
    },
    snapshot(playerId) {
      const me = agents.get(playerId);
      const done = phase === "DONE";
      return {
        you: playerId, phase, stability: Math.round(stability), timeLeft: Math.max(0, Math.ceil(DURATION - elapsed)),
        role: me ? (me.saboteur ? "SABOTEUR" : "CREW") : "SPECTATOR", alive: me?.alive ?? false, canCallVote: !!me && !me.calledVote && me.alive,
        surgeIn: me?.saboteur ? Math.max(0, Math.ceil(me.surgeReady)) : null,
        partners: me?.saboteur ? [...agents.values()].filter((a) => a.saboteur && a.id !== playerId).map((a) => a.name) : [],
        panels: panels.map((p, i) => ({ n: i + 1, status: p.status, lastEvent: p.lastEvent, code: p.viewer === playerId || done ? p.code : null, viewer: done ? agents.get(p.viewer)?.name : undefined })),
        players: [...agents.values()].map((a) => ({ id: a.id, name: a.name, alive: a.alive, voted: votes.has(a.id), saboteur: done || !a.alive ? a.saboteur : undefined })),
        vote: phase === "VOTE" ? { caller, timer: Math.ceil(voteTimer), mine: votes.get(playerId) ?? null } : null,
        feed, winner, reason, telemetry: done ? telemetry : null,
      };
    },
    over: () => phase === "DONE",
    results() {
      return [...agents.values()].map((a) => {
        const won = (winner === "CREW" && !a.saboteur) || (winner === "SABOTEURS" && a.saboteur);
        const score = (won ? 800 : 200) + (a.saboteur ? a.surges * 30 : a.correct * 40);
        return { playerId: a.id, score, won, line: `${a.saboteur ? "Saboteur" : "Crew"} · ${won ? "won" : "lost"}` };
      });
    },
    summary: () => ({ winner, reason, telemetry }),
    playerLeft(playerId) {
      const a = agents.get(playerId);
      if (a && a.alive) { a.alive = false; post(`${a.name} disconnected.`); for (const p of panels) if (p.viewer === a.id) p.viewer = randomViewer(); checkWin(); }
    },
  } satisfies RoomGame;
};
