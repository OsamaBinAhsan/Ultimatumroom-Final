"use client";
import { useEffect, useRef } from "react";
import { slicerSim, LANES, TICKS_PER_BEAT, comboMultiplier, type SliceState } from "@/lib/games/sim/slicer";
import type { UltimatumGameConfig } from "@/lib/types/arcade";
import { anyKey, hudText, startSoloGame, type SoloGameSpec } from "../runtime/solo";

const W = 1280, H = 720;
const HORIZON = 150, STRIKE = 600, LOOKAHEAD = 110;
const LANE_KEYS = [["KeyD", "ArrowLeft"], ["KeyF", "ArrowDown"], ["KeyJ", "ArrowUp"], ["KeyK", "ArrowRight"]];
const LANE_LABEL = ["D", "F", "J", "K"];

/** 0 at the strike line, 1 at the horizon → screen y and lane scale. */
function project(z: number) {
  const p = 1 / (1 + 3 * z);
  const q = (p - 0.25) / 0.75;
  return { y: HORIZON + (STRIKE - HORIZON) * q, scale: 0.22 + 0.78 * q };
}
function laneX(lane: number, scale: number) {
  const laneW = 170 * scale;
  return W / 2 + (lane - (LANES - 1) / 2) * laneW;
}

const flashes: { lane: number; text: string; life: number; color: string }[] = [];

const spec: SoloGameSpec<SliceState> = {
  sim: slicerSim,
  width: W,
  height: H,
  captureKeys: ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"],
  readInput(keys, t) {
    let m = 0;
    for (let l = 0; l < LANES; l++) if (anyKey(keys, LANE_KEYS[l]) || t.lanes[l]) m |= 1 << l;
    return m;
  },
  onTick(s, ctx) {
    const beat = Math.floor(s.tick / TICKS_PER_BEAT);
    if (beat !== Math.floor((s.tick - 1) / TICKS_PER_BEAT) && !s.over) ctx.config.fx.sound("tick", 0.3);
    for (const e of s.events) {
      if (e.type === "hit") {
        const color = e.result === "perfect" ? ctx.colors.primary : e.result === "great" ? ctx.colors.accent : "#eab308";
        ctx.particles.burst(laneX(e.lane, 1), STRIKE, ctx.colors.particle, e.result === "perfect" ? 22 : 12, 5, 3);
        flashes.push({ lane: e.lane, text: e.result.toUpperCase(), life: 30, color });
        ctx.config.fx.sound(e.result === "perfect" ? "perfect" : "hit", 0.5);
        if (e.result === "perfect") ctx.config.fx.shake(2);
      } else if (e.type === "miss") {
        flashes.push({ lane: e.lane, text: "MISS", life: 30, color: "#ff3b5c" });
        ctx.config.fx.sound("miss");
      } else if (e.type === "whiff") ctx.config.fx.sound("miss", 0.3);
    }
  },
  draw(g, s, ctx) {
    g.fillStyle = "#05060a";
    g.fillRect(0, 0, W, H);
    // sky glow + sun
    const sky = g.createLinearGradient(0, 0, 0, HORIZON + 40);
    sky.addColorStop(0, "#05060a");
    sky.addColorStop(1, ctx.colors.accent + "55");
    g.fillStyle = sky;
    g.fillRect(0, 0, W, HORIZON + 40);
    g.fillStyle = ctx.colors.accent;
    g.globalAlpha = 0.6;
    g.beginPath();
    g.arc(W / 2, HORIZON, 70, Math.PI, 0);
    g.fill();
    g.globalAlpha = 1;

    // highway
    const nearL = laneX(-0.5, 1), nearR = laneX(LANES - 0.5, 1);
    const farL = laneX(-0.5, 0.22), farR = laneX(LANES - 0.5, 0.22);
    g.fillStyle = "#0a0c14";
    g.beginPath();
    g.moveTo(farL, HORIZON); g.lineTo(farR, HORIZON); g.lineTo(nearR + 80, H); g.lineTo(nearL - 80, H);
    g.fill();
    // lane rails
    g.strokeStyle = ctx.colors.primary;
    g.lineWidth = 2;
    g.globalAlpha = 0.5;
    for (let l = 0; l <= LANES; l++) {
      g.beginPath();
      g.moveTo(laneX(l - 0.5, 0.22), HORIZON);
      g.lineTo(laneX(l - 0.5, 1) + (l - LANES / 2) * 40, H);
      g.stroke();
    }
    // moving beat lines
    g.globalAlpha = 0.25;
    for (let k = 0; k < 8; k++) {
      const beatTick = (Math.floor(s.tick / TICKS_PER_BEAT) + k) * TICKS_PER_BEAT;
      const z = (beatTick - s.tick) / LOOKAHEAD;
      if (z < 0 || z > 1) continue;
      const { y, scale } = project(z);
      g.beginPath();
      g.moveTo(laneX(-0.5, scale), y);
      g.lineTo(laneX(LANES - 0.5, scale), y);
      g.stroke();
    }
    g.globalAlpha = 1;

    // strike line + pads
    const held = s.prevInput;
    for (let l = 0; l < LANES; l++) {
      const x = laneX(l, 1);
      const on = (held & (1 << l)) !== 0;
      g.fillStyle = on ? ctx.colors.primary : "#141826";
      g.globalAlpha = on ? 0.5 : 1;
      g.fillRect(x - 78, STRIKE - 10, 156, 20);
      g.globalAlpha = 1;
      g.strokeStyle = ctx.colors.primary;
      g.strokeRect(x - 78, STRIKE - 10, 156, 20);
      hudText(g, LANE_LABEL[l], x, STRIKE + 26, "#8a93a8", 18, "center");
    }

    // notes (far to near)
    for (let i = s.notes.length - 1; i >= s.cursor; i--) {
      const n = s.notes[i];
      if (n.judged) continue;
      const z = (n.t - s.tick) / LOOKAHEAD;
      if (z > 1 || z < -0.08) continue;
      const { y, scale } = project(Math.max(0, z));
      const x = laneX(n.lane, scale);
      const w = 120 * scale, h = 26 * scale;
      g.fillStyle = n.lane % 2 ? ctx.colors.accent : ctx.colors.primary;
      g.shadowColor = g.fillStyle;
      g.shadowBlur = 18 * scale;
      g.beginPath();
      g.moveTo(x - w / 2, y);
      g.lineTo(x, y - h);
      g.lineTo(x + w / 2, y);
      g.lineTo(x, y + h * 0.5);
      g.fill();
      g.shadowBlur = 0;
    }
    ctx.particles.draw(g);

    for (const f of flashes) {
      g.globalAlpha = f.life / 30;
      hudText(g, f.text, laneX(f.lane, 1), STRIKE - 70 - (30 - f.life), f.color, 20, "center");
      f.life--;
    }
    g.globalAlpha = 1;
    for (let i = flashes.length - 1; i >= 0; i--) if (flashes[i].life <= 0) flashes.splice(i, 1);

    // HUD
    hudText(g, String(s.score).padStart(8, "0"), 28, 24, "#e8ecf4", 28);
    hudText(g, `COMBO ${s.combo}  x${comboMultiplier(s.combo)}`, 28, 60, ctx.colors.primary, 16);
    g.fillStyle = "#141826";
    g.fillRect(W - 228, 30, 200, 10);
    g.fillStyle = s.energy > 30 ? ctx.colors.primary : "#ff3b5c";
    g.fillRect(W - 228, 30, 2 * Math.max(0, s.energy), 10);
    hudText(g, "ENERGY", W - 228, 46, "#8a93a8", 12);
    const progress = Math.min(1, s.tick / s.endTick);
    g.fillStyle = ctx.colors.accent;
    g.fillRect(0, H - 3, W * progress, 3);
  },
};

export default function CyberSlicer2099(config: UltimatumGameConfig) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    flashes.length = 0;
    return startSoloGame(ref.current!, spec, config);
  }, [config]);
  return <canvas ref={ref} className="game-canvas" aria-label="Cyber Slicer 2099 game canvas" />;
}
