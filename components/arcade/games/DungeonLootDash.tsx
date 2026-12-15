"use client";
import { useEffect, useRef } from "react";
import { dungeonSim, DUN, DUN_INPUT, type DunState } from "@/lib/games/sim/dungeon";
import type { UltimatumGameConfig } from "@/lib/types/arcade";
import { anyKey, hudText, startSoloGame, type SoloGameSpec } from "../runtime/solo";

const BRICK = "#1a1d2b";

const spec: SoloGameSpec<DunState> = {
  sim: dungeonSim,
  width: DUN.W,
  height: DUN.H,
  captureKeys: ["Space", "ArrowUp", "ArrowDown"],
  readInput(keys, t) {
    let m = 0;
    if (anyKey(keys, ["Space", "KeyW", "ArrowUp"]) || t.a || t.y < -0.5) m |= DUN_INPUT.JUMP;
    if (anyKey(keys, ["KeyS", "ArrowDown"]) || t.b || t.y > 0.5) m |= DUN_INPUT.SLIDE;
    return m;
  },
  onTick(s, ctx) {
    for (const e of s.events) {
      if (e.type === "coin") {
        ctx.particles.burst(e.x - s.distance, e.y, "#eab308", 6, 2.5, 3);
        ctx.config.fx.sound("coin");
      } else if (e.type === "jump") ctx.config.fx.sound("jump");
      else if (e.type === "power") { ctx.config.fx.sound("power"); ctx.config.fx.shake(4); }
      else if (e.type === "dead") { ctx.particles.burst(DUN.PX, s.py - 25, ctx.colors.accent, 40, 6, 4); ctx.config.fx.shake(14); }
    }
    if (ctx.trail && s.tick % 3 === 0 && !s.over) ctx.particles.burst(DUN.PX - 16, s.py - 10, ctx.colors.particle, 1, 0.6, 4);
  },
  draw(g, s, ctx) {
    const d = s.distance;
    // backdrop: two parallax layers of dungeon arches
    const sky = g.createLinearGradient(0, 0, 0, DUN.H);
    sky.addColorStop(0, "#07080d");
    sky.addColorStop(1, "#11131c");
    g.fillStyle = sky;
    g.fillRect(0, 0, DUN.W, DUN.H);
    for (const [speed, color, h] of [[0.2, "#0d0f17", 360], [0.5, "#131624", 250]] as const) {
      g.fillStyle = color;
      const span = 220;
      const off = (d * speed) % span;
      for (let x = -off - span; x < DUN.W + span; x += span) {
        g.fillRect(x, DUN.GROUND - h, 26, h);
        g.beginPath();
        g.arc(x + span / 2 + 13, DUN.GROUND - h + 10, span / 2 - 13, Math.PI, 0);
        g.lineTo(x + span, DUN.GROUND - h + 10);
        g.lineTo(x + span, DUN.GROUND - h - 30);
        g.lineTo(x, DUN.GROUND - h - 30);
        g.fill();
      }
    }
    // torches
    for (let x = -((d * 0.5) % 440); x < DUN.W; x += 440) {
      const flick = 0.6 + 0.4 * Math.sin((ctx.frame + x) * 0.3);
      const glow = g.createRadialGradient(x + 120, 300, 2, x + 120, 300, 70);
      glow.addColorStop(0, `rgba(234,179,8,${0.35 * flick})`);
      glow.addColorStop(1, "rgba(234,179,8,0)");
      g.fillStyle = glow;
      g.fillRect(x + 50, 230, 140, 140);
    }

    // floor with pits cut out
    const pits = s.hazards.filter((h) => h.kind === "pit").map((h) => [h.x - d, h.x - d + h.w] as const);
    g.fillStyle = BRICK;
    let cursor = 0;
    for (const [a, b] of [...pits, [DUN.W + 1000, DUN.W + 1000] as const].sort((p, q) => p[0] - q[0])) {
      if (a > cursor) g.fillRect(cursor, DUN.GROUND, a - cursor, DUN.H - DUN.GROUND);
      cursor = Math.max(cursor, b);
    }
    g.strokeStyle = "#2a2f45";
    g.lineWidth = 2;
    g.beginPath();
    for (let x = -(d % 64); x < DUN.W; x += 64) { g.moveTo(x, DUN.GROUND + 4); g.lineTo(x, DUN.GROUND + 30); }
    g.stroke();
    g.fillStyle = "#2bd980";
    g.globalAlpha = 0.6;
    cursor = 0;
    for (const [a, b] of [...pits, [DUN.W + 1000, DUN.W + 1000] as const].sort((p, q) => p[0] - q[0])) {
      if (a > cursor) g.fillRect(cursor, DUN.GROUND, a - cursor, 2);
      cursor = Math.max(cursor, b);
    }
    g.globalAlpha = 1;

    // hazards
    for (const h of s.hazards) {
      const x = h.x - d;
      if (x > DUN.W + 60 || x + h.w < -60) continue;
      if (h.kind === "spike") {
        g.fillStyle = "#ff3b5c";
        g.beginPath();
        for (let i = 0; i < 4; i++) {
          const sx = x + (i * h.w) / 4;
          g.moveTo(sx, h.y + h.h);
          g.lineTo(sx + h.w / 8, h.y);
          g.lineTo(sx + h.w / 4, h.y + h.h);
        }
        g.fill();
      } else if (h.kind === "block") {
        g.fillStyle = "#3a3f5c";
        g.fillRect(x, h.y, h.w, h.h);
        g.strokeStyle = "#ff3b5c";
        g.strokeRect(x + 1, h.y + 1, h.w - 2, h.h - 2);
      } else if (h.kind === "bat") {
        const flap = Math.sin(ctx.frame * 0.4) * 8;
        g.fillStyle = "#a78bfa";
        g.beginPath();
        g.ellipse(x + h.w / 2, h.y + h.h / 2, 10, 9, 0, 0, Math.PI * 2);
        g.moveTo(x + h.w / 2, h.y + h.h / 2);
        g.lineTo(x - 2, h.y + flap);
        g.lineTo(x + 10, h.y + h.h / 2 + 4);
        g.moveTo(x + h.w / 2, h.y + h.h / 2);
        g.lineTo(x + h.w + 2, h.y + flap);
        g.lineTo(x + h.w - 10, h.y + h.h / 2 + 4);
        g.fill();
        g.fillStyle = "#ff3b5c";
        g.fillRect(x + h.w / 2 - 5, h.y + h.h / 2 - 3, 3, 3);
        g.fillRect(x + h.w / 2 + 2, h.y + h.h / 2 - 3, 3, 3);
      }
    }

    // pickups
    for (const p of s.pickups) {
      if (p.taken) continue;
      const x = p.x - d;
      if (x < -40 || x > DUN.W + 40) continue;
      if (p.kind === "coin") {
        const w = Math.abs(Math.sin((ctx.frame + p.x) * 0.08)) * 9 + 2;
        g.fillStyle = "#eab308";
        g.beginPath();
        g.ellipse(x, p.y, w, 11, 0, 0, Math.PI * 2);
        g.fill();
      } else {
        g.fillStyle = p.kind === "magnet" ? "#00f0ff" : "#ff0077";
        g.shadowColor = g.fillStyle;
        g.shadowBlur = 16;
        g.fillRect(x - 13, p.y - 13, 26, 26);
        g.shadowBlur = 0;
        hudText(g, p.kind === "magnet" ? "M" : "x2", x, p.y - 9, "#05060a", 16, "center");
      }
    }

    // runner
    const ph = s.sliding ? DUN.SLIDE_H : DUN.PH;
    const bob = s.grounded && !s.sliding ? Math.abs(Math.sin(s.distance * 0.04)) * 3 : 0;
    const top = s.py - ph - bob;
    g.fillStyle = ctx.colors.primary;
    g.fillRect(DUN.PX - DUN.PW / 2, top, DUN.PW, ph);
    g.fillStyle = ctx.colors.accent;
    g.fillRect(DUN.PX - DUN.PW / 2, top + (s.sliding ? 4 : 10), DUN.PW, 6);
    g.fillStyle = "#05060a";
    g.fillRect(DUN.PX + 6, top + (s.sliding ? 6 : 12), 5, 3);
    if (s.magnet > 0) {
      g.strokeStyle = "#00f0ff";
      g.globalAlpha = 0.25 + 0.15 * Math.sin(ctx.frame * 0.2);
      g.beginPath();
      g.arc(DUN.PX, s.py - ph / 2, 60, 0, Math.PI * 2);
      g.stroke();
      g.globalAlpha = 1;
    }
    ctx.particles.draw(g);

    hudText(g, String(dungeonSim.score(s)).padStart(6, "0"), 28, 24, "#e8ecf4", 28);
    hudText(g, `${Math.floor(s.distance / 10)} m · ◎ ${s.coins}`, 28, 60, "#8a93a8", 16);
    const tags = [s.magnet > 0 ? "MAGNET" : "", s.double > 0 ? "x2 COINS" : ""].filter(Boolean).join("  ");
    if (tags) hudText(g, tags, DUN.W - 28, 26, "#00f0ff", 16, "right");
  },
};

export default function DungeonLootDash(config: UltimatumGameConfig) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => startSoloGame(ref.current!, spec, config), [config]);
  return <canvas ref={ref} className="game-canvas" aria-label="Dungeon Loot Dash game canvas" />;
}
