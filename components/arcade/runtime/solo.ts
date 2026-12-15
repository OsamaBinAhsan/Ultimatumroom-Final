"use client";
import { InputRecorder, TICK_MS, type SoloSimulation } from "@/lib/games/sim/common";
import type { TouchInput, UltimatumGameConfig } from "@/lib/types/arcade";

/**
 * Shared fixed-step loop for the three solo games. The simulation advances in
 * exact 60 Hz ticks (the same code the server replays), the renderer draws as
 * often as the display allows, and every tick's input mask is recorded.
 */

export interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; size: number }

export class Particles {
  list: Particle[] = [];
  burst(x: number, y: number, color: string, count = 14, speed = 4, size = 3) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.3 + Math.random());
      const life = 24 + Math.random() * 24;
      this.list.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life, max: life, color, size });
    }
    if (this.list.length > 600) this.list.splice(0, this.list.length - 600);
  }
  update() {
    for (const p of this.list) { p.x += p.vx; p.y += p.vy; p.vx *= 0.96; p.vy *= 0.96; p.life--; }
    this.list = this.list.filter((p) => p.life > 0);
  }
  draw(ctx: CanvasRenderingContext2D, ox = 0, oy = 0) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const p of this.list) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - ox - p.size / 2, p.y - oy - p.size / 2, p.size, p.size);
    }
    ctx.restore();
  }
}

export interface Keys { down: Set<string> }

export interface SoloGameSpec<S> {
  sim: SoloSimulation<S>;
  width: number;
  height: number;
  /** Builds this tick's input mask from keyboard + touch. */
  readInput: (keys: Keys, touch: TouchInput) => number;
  /** Called after each tick with the state (read its events for juice). */
  onTick?: (state: S, ctx: RunCtx) => void;
  draw: (g: CanvasRenderingContext2D, state: S, ctx: RunCtx) => void;
  /** Keys whose default browser action (scrolling) should be blocked. */
  captureKeys: string[];
}

export interface RunCtx {
  config: UltimatumGameConfig;
  particles: Particles;
  colors: { primary: string; accent: string; particle: string };
  frame: number;
  shake: number;
  trail: boolean;
}

export function startSoloGame<S>(canvas: HTMLCanvasElement, spec: SoloGameSpec<S>, config: UltimatumGameConfig) {
  const g = canvas.getContext("2d")!;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = spec.width * dpr;
  canvas.height = spec.height * dpr;

  const state = spec.sim.create(config.seed, gearFromLoadout(config));
  const recorder = new InputRecorder();
  const keys: Keys = { down: new Set() };
  const ctx: RunCtx = {
    config,
    particles: new Particles(),
    colors: {
      primary: config.loadout.visualSkin?.primaryColor ?? "#00f0ff",
      accent: config.loadout.visualSkin?.accentColor ?? "#ff0077",
      particle: config.loadout.actionJuice?.particleColor ?? config.loadout.visualSkin?.primaryColor ?? "#00f0ff",
    },
    frame: 0,
    shake: 0,
    trail: !!config.loadout.actionJuice?.trailEffect,
  };

  const onKey = (e: KeyboardEvent) => {
    if (spec.captureKeys.includes(e.code)) e.preventDefault();
    if (e.type === "keydown") keys.down.add(e.code);
    else keys.down.delete(e.code);
  };
  const onBlur = () => keys.down.clear();
  window.addEventListener("keydown", onKey);
  window.addEventListener("keyup", onKey);
  window.addEventListener("blur", onBlur);

  let raf = 0;
  let last = performance.now();
  let acc = 0;
  let done = false;

  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    acc += Math.min(250, now - last);
    last = now;
    let steps = 0;
    while (acc >= TICK_MS && steps < 8 && !done) {
      const mask = spec.readInput(keys, config.touch.current);
      recorder.push(mask);
      spec.sim.step(state, mask);
      spec.onTick?.(state, ctx);
      acc -= TICK_MS;
      steps++;
      if (spec.sim.isOver(state) || spec.sim.tick(state) >= spec.sim.maxTicks) {
        done = true;
        config.fx.sound("lose");
        // Let the last frame and particles play out briefly before handing over.
        setTimeout(() => config.onRunComplete({ inputs: recorder.data }), 900);
      }
    }
    ctx.particles.update();
    ctx.frame++;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    spec.draw(g, state, ctx);
  };
  raf = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("keydown", onKey);
    window.removeEventListener("keyup", onKey);
    window.removeEventListener("blur", onBlur);
  };
}

/** Mirrors lib/arcade.ts gearMods on the client so the preview matches the server replay. */
function gearFromLoadout(config: UltimatumGameConfig) {
  const g = config.loadout.gameGear;
  return g && g.modifierKey ? { [g.modifierKey]: g.numericValue } : {};
}

export function anyKey(keys: Keys, codes: string[]) {
  for (const c of codes) if (keys.down.has(c)) return true;
  return false;
}

/** Neon grid backdrop shared by the solo games. */
export function neonBackdrop(g: CanvasRenderingContext2D, w: number, h: number, color: string, offsetX = 0, offsetY = 0, step = 64) {
  g.fillStyle = "#05060a";
  g.fillRect(0, 0, w, h);
  g.strokeStyle = color;
  g.globalAlpha = 0.07;
  g.lineWidth = 1;
  g.beginPath();
  for (let x = -((offsetX % step) + step) % step; x < w; x += step) { g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, h); }
  for (let y = -((offsetY % step) + step) % step; y < h; y += step) { g.moveTo(0, y + 0.5); g.lineTo(w, y + 0.5); }
  g.stroke();
  g.globalAlpha = 1;
}

export function hudText(g: CanvasRenderingContext2D, text: string, x: number, y: number, color = "#e8ecf4", size = 22, align: CanvasTextAlign = "left") {
  g.font = `500 ${size}px "JetBrains Mono", ui-monospace, monospace`;
  g.textAlign = align;
  g.textBaseline = "top";
  g.fillStyle = color;
  g.fillText(text, x, y);
}
