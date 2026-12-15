"use client";
import { useEffect, useRef } from "react";
import { asteroidsSim, AST_INPUT, type AstState } from "@/lib/games/sim/asteroids";
import { DIR_X, DIR_Y } from "@/lib/games/sim/common";
import type { UltimatumGameConfig } from "@/lib/types/arcade";
import { anyKey, hudText, neonBackdrop, startSoloGame, type SoloGameSpec } from "../runtime/solo";

const VIEW_W = 1280, VIEW_H = 720;

function rockPath(g: CanvasRenderingContext2D, r: AstState["rocks"][number], rot: number) {
  const pts = 11;
  g.beginPath();
  for (let i = 0; i < pts; i++) {
    const a = (i / pts) * Math.PI * 2 + rot;
    const jag = 0.72 + (((r.shape * (i + 3) * 2654435761) >>> 0) % 1000) / 1000 * 0.34;
    const x = r.x + Math.cos(a) * r.r * jag, y = r.y + Math.sin(a) * r.r * jag;
    if (i) g.lineTo(x, y); else g.moveTo(x, y);
  }
  g.closePath();
}

const spec: SoloGameSpec<AstState> = {
  sim: asteroidsSim,
  width: VIEW_W,
  height: VIEW_H,
  captureKeys: ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"],
  readInput(keys, t) {
    let m = 0;
    if (anyKey(keys, ["KeyA", "ArrowLeft"]) || t.x < -0.35) m |= AST_INPUT.LEFT;
    if (anyKey(keys, ["KeyD", "ArrowRight"]) || t.x > 0.35) m |= AST_INPUT.RIGHT;
    if (anyKey(keys, ["KeyW", "ArrowUp"]) || t.y < -0.35) m |= AST_INPUT.THRUST;
    if (anyKey(keys, ["Space", "KeyJ"]) || t.a) m |= AST_INPUT.FIRE;
    return m;
  },
  onTick(s, ctx) {
    for (const e of s.events) {
      if (e.type === "fire") ctx.config.fx.sound("fire");
      else if (e.type === "boom") {
        ctx.particles.burst(e.x, e.y, ctx.colors.particle, 8 + e.size * 6, 2 + e.size, 3);
        ctx.config.fx.sound("boom", e.size / 3);
        ctx.config.fx.shake(e.size * 2.5);
      } else if (e.type === "shipLost") {
        ctx.particles.burst(e.x, e.y, ctx.colors.accent, 40, 6, 4);
        ctx.config.fx.sound("lose");
        ctx.config.fx.shake(14);
      } else if (e.type === "level") ctx.config.fx.sound("power");
    }
    if (ctx.trail && s.ship.alive && s.ship.thrusting && s.tick % 2 === 0) {
      ctx.particles.burst(s.ship.x - DIR_X[s.ship.dir] * 14, s.ship.y - DIR_Y[s.ship.dir] * 14, ctx.colors.accent, 1, 1, 3);
    }
  },
  draw(g, s, ctx) {
    // Level 10+ expands the world: zoom out to fit it.
    const scale = Math.min(VIEW_W / s.width, VIEW_H / s.height);
    neonBackdrop(g, VIEW_W, VIEW_H, ctx.colors.primary, 0, 0, 64);
    g.save();
    g.translate((VIEW_W - s.width * scale) / 2, (VIEW_H - s.height * scale) / 2);
    g.scale(scale, scale);
    g.lineJoin = "round";

    // rocks
    g.lineWidth = 2;
    g.strokeStyle = "#c9d2e3";
    for (const r of s.rocks) {
      rockPath(g, r, r.spin * s.tick);
      g.stroke();
    }

    // missiles
    g.fillStyle = ctx.colors.accent;
    g.shadowColor = ctx.colors.accent;
    g.shadowBlur = 10;
    for (const m of s.missiles) if (m.active) g.fillRect(m.x - 2.5, m.y - 2.5, 5, 5);
    g.shadowBlur = 0;

    // ship
    const sh = s.ship;
    if (sh.alive && !(sh.invuln > 0 && Math.floor(sh.invuln / 6) % 2 === 0)) {
      const dx = DIR_X[sh.dir], dy = DIR_Y[sh.dir];
      const px = -dy, py = dx;
      g.strokeStyle = ctx.colors.primary;
      g.shadowColor = ctx.colors.primary;
      g.shadowBlur = 14;
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(sh.x + dx * 18, sh.y + dy * 18);
      g.lineTo(sh.x - dx * 12 + px * 11, sh.y - dy * 12 + py * 11);
      g.lineTo(sh.x - dx * 6, sh.y - dy * 6);
      g.lineTo(sh.x - dx * 12 - px * 11, sh.y - dy * 12 - py * 11);
      g.closePath();
      g.stroke();
      if (sh.thrusting && ctx.frame % 4 < 2) {
        g.strokeStyle = ctx.colors.accent;
        g.beginPath();
        g.moveTo(sh.x - dx * 9 + px * 5, sh.y - dy * 9 + py * 5);
        g.lineTo(sh.x - dx * 24, sh.y - dy * 24);
        g.lineTo(sh.x - dx * 9 - px * 5, sh.y - dy * 9 - py * 5);
        g.stroke();
      }
      g.shadowBlur = 0;
    }
    ctx.particles.draw(g);
    g.restore();

    hudText(g, String(s.score).padStart(7, "0"), 28, 24, "#e8ecf4", 28);
    hudText(g, `WAVE ${s.level}`, VIEW_W / 2, 24, ctx.colors.primary, 18, "center");
    hudText(g, "▲ ".repeat(Math.max(0, s.lives)).trim(), VIEW_W - 28, 26, ctx.colors.primary, 20, "right");
    if (s.rocks.length === 0 && s.nextWaveIn > 0) hudText(g, `WAVE ${s.level + 1} INCOMING`, VIEW_W / 2, VIEW_H / 2 - 16, ctx.colors.accent, 30, "center");
  },
};

export default function NeonAsteroidBlitz(config: UltimatumGameConfig) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => startSoloGame(ref.current!, spec, config), [config]);
  return <canvas ref={ref} className="game-canvas" aria-label="Neon Asteroid Blitz game canvas" />;
}
