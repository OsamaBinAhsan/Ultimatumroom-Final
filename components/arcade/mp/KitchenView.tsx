"use client";
import { useEffect, useRef } from "react";
import type { MpViewProps } from "./types";
import { useMoveInput, useSnapBuffer } from "./useMoveInput";

interface Ing { type: "ing"; kind: string; state: string }
interface Plate { type: "plate"; items: Ing[] }
type Item = Ing | Plate;
interface Chef { id: string; name: string; x: number; y: number; fx: number; fy: number; holding: Item | null; slot: number }
interface Snap {
  you: string; time: number; score: number; map: string[];
  chefs: Chef[]; tiles: { x: number; y: number; item: Item | null; progress: number; fire: boolean; extinguish: number }[];
  orders: { id: number; name: string; needs: string[]; left: number; max: number }[]; toasts: string[];
  constants: { CHOP_TIME: number; COOK_TIME: number; BURN_TIME: number };
}

const T = 80; // px per tile on a 1280x720 canvas
const CHEF_COLORS = ["#00f0ff", "#ff0077", "#eab308", "#2bd980"];
const ING_COLOR: Record<string, string> = { tomato: "#ff3b5c", lettuce: "#2bd980", meat: "#c2410c", bun: "#eab308" };
const TILE_STYLE: Record<string, [string, string]> = {
  "#": ["#1c2030", ""], T: ["#3b1520", "TOMATO"], L: ["#123322", "LETTUCE"], M: ["#3a1f10", "MEAT"], B: ["#3a2f0d", "BUNS"],
  P: ["#232838", "PLATES"], X: ["#2a1218", "TRASH"], W: ["#0d2a30", "SERVE"], C: ["#2b2414", "CHOP"], S: ["#301818", "STOVE"],
};

function drawIng(g: CanvasRenderingContext2D, ing: Ing, x: number, y: number, r: number) {
  g.fillStyle = ing.state === "burnt" ? "#222" : ING_COLOR[ing.kind];
  if (ing.state === "chopped") {
    for (let i = 0; i < 3; i++) g.fillRect(x - r + i * r * 0.7, y - r * 0.35, r * 0.55, r * 0.7);
  } else if (ing.kind === "bun") {
    g.beginPath(); g.ellipse(x, y, r, r * 0.65, 0, 0, Math.PI * 2); g.fill();
  } else {
    g.beginPath(); g.arc(x, y, r * (ing.state === "cooked" ? 0.85 : 1), 0, Math.PI * 2); g.fill();
    if (ing.state === "cooked") { g.strokeStyle = "#5a1d06"; g.lineWidth = 3; g.stroke(); }
  }
}
function drawItem(g: CanvasRenderingContext2D, it: Item, x: number, y: number, scale = 1) {
  if (it.type === "plate") {
    g.fillStyle = "#e8ecf4";
    g.beginPath(); g.ellipse(x, y, 26 * scale, 18 * scale, 0, 0, Math.PI * 2); g.fill();
    it.items.forEach((ing, i) => drawIng(g, ing, x + (i - (it.items.length - 1) / 2) * 14 * scale, y - 2, 9 * scale));
  } else drawIng(g, it, x, y, 14 * scale);
}

export default function KitchenView({ snap, send, meId, fx, touch, touchTick }: MpViewProps) {
  const s = snap as Snap;
  const canvas = useRef<HTMLCanvasElement>(null);
  const buf = useSnapBuffer(s);
  const prevScore = useRef(s.score);

  useMoveInput(send, touch, touchTick, { onA: () => { send({ pick: true }); fx.sound("click"); }, holdB: true });

  useEffect(() => {
    if (s.score > prevScore.current) { fx.sound("coin"); fx.shake(3); }
    else if (s.score < prevScore.current) fx.sound("miss");
    prevScore.current = s.score;
  }, [s.score, fx]);

  useEffect(() => {
    const c = canvas.current!;
    const g = c.getContext("2d")!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = 1280 * dpr; c.height = 720 * dpr;
    let raf = 0;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const { prev, cur, at } = buf.current;
      const k = Math.min(1, (performance.now() - at) / 50);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = "#0b0d14"; g.fillRect(0, 0, 1280, 720);
      // floor checker
      cur.map.forEach((row, y) => [...row].forEach((ch, x) => {
        const px = x * T, py = y * T;
        if (ch === ".") { g.fillStyle = (x + y) % 2 ? "#12151f" : "#151927"; g.fillRect(px, py, T, T); return; }
        const [bg, label] = TILE_STYLE[ch] ?? ["#1c2030", ""];
        g.fillStyle = bg; g.fillRect(px + 2, py + 2, T - 4, T - 4);
        g.strokeStyle = "#2a3045"; g.strokeRect(px + 2.5, py + 2.5, T - 5, T - 5);
        if (label) { g.font = '500 11px "JetBrains Mono", monospace'; g.fillStyle = "#8a93a8"; g.textAlign = "center"; g.fillText(label, px + T / 2, py + T - 10); }
      }));
      for (const t of cur.tiles) {
        const px = t.x * T + T / 2, py = t.y * T + T / 2 - 6;
        if (t.item) drawItem(g, t.item, px, py);
        if (t.fire) {
          const f = 0.7 + 0.3 * Math.sin(performance.now() / 80 + t.x);
          g.fillStyle = `rgba(255,120,20,${f})`;
          g.beginPath(); g.moveTo(px - 22, py + 18); g.quadraticCurveTo(px, py - 40 * f, px + 22, py + 18); g.fill();
        }
        const total = t.fire ? 1.5 : t.item?.type === "ing" && t.item.kind === "meat" ? cur.constants.COOK_TIME : cur.constants.CHOP_TIME;
        const prog = t.fire ? t.extinguish / 1.5 : t.progress / total;
        if (prog > 0 && (t.fire || !(t.item?.type === "ing" && t.item.state === "cooked"))) {
          g.fillStyle = "#05060a"; g.fillRect(t.x * T + 10, t.y * T + 6, T - 20, 7);
          g.fillStyle = t.fire ? "#00f0ff" : "#2bd980"; g.fillRect(t.x * T + 10, t.y * T + 6, (T - 20) * Math.min(1, prog), 7);
        } else if (t.item?.type === "ing" && t.item.state === "cooked" && t.progress > cur.constants.COOK_TIME) {
          const burn = (t.progress - cur.constants.COOK_TIME) / cur.constants.BURN_TIME;
          g.fillStyle = burn > 0.6 && Math.floor(performance.now() / 150) % 2 ? "#ff3b5c" : "#eab308";
          g.fillRect(t.x * T + 10, t.y * T + 6, (T - 20) * burn, 7);
        }
      }
      for (const ch of cur.chefs) {
        const p = prev && (prev as Snap).chefs.find((q) => q.id === ch.id);
        const x = (p ? p.x + (ch.x - p.x) * k : ch.x) * T, y = (p ? p.y + (ch.y - p.y) * k : ch.y) * T;
        const col = CHEF_COLORS[ch.slot % 4];
        g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.ellipse(x, y + 22, 22, 8, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = col; g.beginPath(); g.arc(x, y, 22, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#f5f5f5"; g.fillRect(x - 14, y - 34, 28, 12); g.beginPath(); g.arc(x, y - 34, 12, Math.PI, 0); g.fill(); // chef hat
        g.fillStyle = "#05060a"; g.fillRect(x + ch.fx * 10 - 3, y + ch.fy * 10 - 3, 6, 6);
        if (ch.holding) drawItem(g, ch.holding, x + ch.fx * 26, y + ch.fy * 26, 0.8);
        g.font = '500 12px "JetBrains Mono", monospace'; g.textAlign = "center"; g.fillStyle = ch.id === meId ? "#fff" : "#8a93a8";
        g.fillText(ch.id === meId ? "YOU" : ch.name.slice(0, 10), x, y + 44);
      }
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [buf, meId]);

  return (
    <div className="mp-canvas-wrap">
      <canvas ref={canvas} className="game-canvas" aria-label="Pixel Kitchen Rush kitchen" />
      <div className="kitchen-hud">
        <div className="hud tabnum">{Math.floor(s.time / 60)}:{String(s.time % 60).padStart(2, "0")} · <b className="accent">{s.score}</b> pts</div>
        <div className="kitchen-orders">
          {s.orders.map((o) => (
            <div key={o.id} className="kitchen-order">
              <b>{o.name}</b>
              <small>{o.needs.map((n) => n.replace(":raw", "").replace(":", " ")).join(" + ")}</small>
              <i style={{ width: `${(o.left / o.max) * 100}%`, background: o.left / o.max < 0.3 ? "#ff3b5c" : "var(--accent)" }} />
            </div>
          ))}
        </div>
        <div className="kitchen-toasts" aria-live="polite">{s.toasts.slice(-3).map((t, i) => <p key={i}>{t}</p>)}</div>
      </div>
    </div>
  );
}
