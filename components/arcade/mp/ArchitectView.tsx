"use client";
import { useEffect, useRef, useState } from "react";
import type { MpViewProps } from "./types";
import { useMoveInput, useSnapBuffer } from "./useMoveInput";

type TrapKind = "wall" | "spike" | "decoy" | "mine";
interface Snap {
  you: string; role: "ARCHITECT" | "RAT"; phase: "BUILD" | "RUN" | "BREAK" | "DONE"; round: number; rounds: number; timer: number; budget: number;
  architect: { id: string; name: string }; size: { w: number; h: number }; fog: number | null;
  exits: { x: number; y: number; real?: boolean }[]; traps: { x: number; y: number; kind: TrapKind; armed: boolean }[];
  rats: { id: string; name: string; x: number; y: number; stun: boolean; escaped: boolean }[];
  scores: { id: string; name: string; score: number }[]; note: string; crown: string | null; log: string[];
}

const TRAPS: { kind: TrapKind; label: string; cost: number; key: string }[] = [
  { kind: "wall", label: "Wall", cost: 50, key: "1" },
  { kind: "spike", label: "Spikes", cost: 120, key: "2" },
  { kind: "decoy", label: "Decoy exit", cost: 150, key: "3" },
  { kind: "mine", label: "Mine", cost: 200, key: "4" },
];
const RAT_COLORS = ["#00f0ff", "#ff0077", "#2bd980", "#a78bfa", "#eab308"];

export default function ArchitectView({ snap, send, meId, fx, touch, touchTick }: MpViewProps) {
  const s = snap as Snap;
  const canvas = useRef<HTMLCanvasElement>(null);
  const buf = useSnapBuffer(s);
  const [tool, setTool] = useState<TrapKind>("wall");
  const isArch = s.role === "ARCHITECT";
  const T = Math.floor(Math.min(1280 / s.size.w, 720 / s.size.h));
  const ox = (1280 - T * s.size.w) / 2, oy = (720 - T * s.size.h) / 2;
  const prevNote = useRef(s.note);

  useMoveInput(send, touch, touchTick, { enabled: !isArch });

  useEffect(() => {
    if (s.note === prevNote.current) return;
    prevNote.current = s.note;
    if (/escaped/.test(s.note)) fx.sound("power");
    else if (/spikes|mine|decoy/.test(s.note)) { fx.sound("boom", 0.6); fx.shake(6); }
  }, [s.note, fx]);

  useEffect(() => {
    if (!isArch) return;
    const onKey = (e: KeyboardEvent) => { const t = TRAPS.find((x) => x.key === e.key); if (t) setTool(t.kind); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isArch]);

  function cellFromEvent(e: React.MouseEvent) {
    const r = canvas.current!.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 1280, y = ((e.clientY - r.top) / r.height) * 720;
    return { x: Math.floor((x - ox) / T), y: Math.floor((y - oy) / T) };
  }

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
      const { w, h } = cur.size;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = "#05060a"; g.fillRect(0, 0, 1280, 720);
      g.save(); g.translate(ox, oy);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const edge = x === 0 || y === 0 || x === w - 1 || y === h - 1;
        g.fillStyle = edge ? "#262b3d" : (x + y) % 2 ? "#0e1119" : "#10131c";
        g.fillRect(x * T, y * T, T, T);
      }
      g.fillStyle = "rgba(43,217,128,.12)"; g.fillRect(T, T, T * 2, T * (h - 2)); // rat start zone
      for (const e of cur.exits) {
        g.fillStyle = e.real === false ? "#7c5f12" : "#eab308";
        g.shadowColor = "#eab308"; g.shadowBlur = 16; g.fillRect(e.x * T + 4, e.y * T + 4, T - 8, T - 8); g.shadowBlur = 0;
        g.fillStyle = "#05060a"; g.font = `600 ${Math.floor(T * 0.32)}px "JetBrains Mono", monospace`; g.textAlign = "center"; g.textBaseline = "middle";
        g.fillText(e.real === false ? "FAKE" : "EXIT", e.x * T + T / 2, e.y * T + T / 2);
      }
      for (const t of cur.traps) {
        const px = t.x * T, py = t.y * T;
        g.globalAlpha = t.armed ? 1 : 0.3;
        if (t.kind === "wall") { g.fillStyle = "#3a3f5c"; g.fillRect(px + 1, py + 1, T - 2, T - 2); g.strokeStyle = "#555c7d"; g.strokeRect(px + 3.5, py + 3.5, T - 7, T - 7); }
        else if (t.kind === "spike") { g.fillStyle = "#ff3b5c"; g.beginPath(); for (let i = 0; i < 3; i++) { g.moveTo(px + 6 + i * (T - 12) / 3, py + T - 8); g.lineTo(px + 6 + (i + 0.5) * (T - 12) / 3, py + 8); g.lineTo(px + 6 + (i + 1) * (T - 12) / 3, py + T - 8); } g.fill(); }
        else if (t.kind === "mine") { g.fillStyle = "#ff0077"; g.beginPath(); g.arc(px + T / 2, py + T / 2, T * 0.22, 0, Math.PI * 2); g.fill(); }
        g.globalAlpha = 1;
      }
      cur.rats.forEach((r, i) => {
        const p = (prev as Snap | null)?.rats.find((q) => q.id === r.id);
        const x = (p ? p.x + (r.x - p.x) * k : r.x) * T, y = (p ? p.y + (r.y - p.y) * k : r.y) * T;
        if (r.escaped) return;
        g.fillStyle = RAT_COLORS[i % RAT_COLORS.length];
        g.globalAlpha = r.stun ? 0.4 + 0.3 * Math.sin(performance.now() / 60) : 1;
        g.beginPath(); g.ellipse(x, y, T * 0.32, T * 0.24, 0, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.arc(x + T * 0.28, y - T * 0.05, T * 0.14, 0, Math.PI * 2); g.fill();
        g.strokeStyle = g.fillStyle as string; g.lineWidth = 2; g.beginPath(); g.moveTo(x - T * 0.3, y); g.quadraticCurveTo(x - T * 0.6, y - T * 0.3, x - T * 0.7, y + T * 0.1); g.stroke();
        g.globalAlpha = 1;
        g.fillStyle = r.id === meId ? "#fff" : "#8a93a8"; g.font = `500 11px "JetBrains Mono", monospace`; g.textAlign = "center"; g.textBaseline = "alphabetic";
        g.fillText(r.id === meId ? "YOU" : r.name.slice(0, 10), x, y - T * 0.45);
      });
      // Fog for rats: only a small circle around you is visible.
      const me = cur.rats.find((r) => r.id === meId);
      if (cur.fog && me && cur.phase === "RUN") {
        const p = (prev as Snap | null)?.rats.find((q) => q.id === meId);
        const mx = (p ? p.x + (me.x - p.x) * k : me.x) * T, my = (p ? p.y + (me.y - p.y) * k : me.y) * T;
        const grad = g.createRadialGradient(mx, my, cur.fog * T * 0.6, mx, my, cur.fog * T);
        grad.addColorStop(0, "rgba(5,6,10,0)"); grad.addColorStop(1, "rgba(5,6,10,0.97)");
        g.fillStyle = grad; g.fillRect(-ox, -oy, 1280, 720);
      }
      g.restore();
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [buf, meId, T, ox, oy]);

  const phaseLabel = s.phase === "BUILD" ? (isArch ? "Build your maze" : `${s.architect.name} is building…`) : s.phase === "RUN" ? (isArch ? "Watch them run" : "Find the Gold Exit") : s.phase === "BREAK" ? "Round over" : "Match over";

  return (
    <div className="mp-canvas-wrap">
      <canvas ref={canvas} className="game-canvas" aria-label="The Architect and The Rat arena"
        style={{ cursor: isArch && s.phase === "BUILD" ? "crosshair" : undefined }}
        onClick={(e) => { if (isArch && s.phase === "BUILD") { send({ kind: "place", ...cellFromEvent(e), trap: tool }); fx.sound("click"); } }}
        onContextMenu={(e) => { if (isArch && s.phase === "BUILD") { e.preventDefault(); send({ kind: "remove", ...cellFromEvent(e) }); } }} />
      <div className="ar-hud">
        <div className="hud">Round {s.round}/{s.rounds} · <b className="accent">{phaseLabel}</b> · {s.timer}s</div>
        <div className="hud dim">{s.role === "ARCHITECT" ? "You are the Architect" : "You are a Rat"}{s.crown === meId ? " · 👑 next Architect" : ""}</div>
        {s.note && <div className="hud" aria-live="polite">{s.note}</div>}
      </div>
      {isArch && s.phase === "BUILD" && (
        <div className="ar-bar" role="toolbar" aria-label="Traps">
          <span className="hud tabnum" style={{ color: "var(--gold)" }}>${s.budget}</span>
          {TRAPS.map((t) => (
            <button key={t.kind} type="button" className={`pill${tool === t.kind ? " on" : ""}`} disabled={t.cost > s.budget} onClick={() => setTool(t.kind)}>{t.key} · {t.label} ${t.cost}</button>
          ))}
          <span className="hud dim">Right-click removes</span>
        </div>
      )}
      <ol className="ar-scores">{s.scores.slice().sort((a, b) => b.score - a.score).map((p) => <li key={p.id}><span>{p.name}{p.id === s.architect.id ? " ⌂" : ""}</span><b className="tabnum">{p.score}</b></li>)}</ol>
    </div>
  );
}
