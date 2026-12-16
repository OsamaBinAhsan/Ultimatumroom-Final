"use client";
import { useRef, useState } from "react";
import type { ReviewMeta } from "@/lib/posts";

/**
 * 1-to-1 spec comparator: drag the split handle (it snaps magnetically to 0/50/100%)
 * to reveal the reviewed product's metrics over the baseline's.
 */
export default function SpecComparator({ product, baseline, specs }: { product: string; baseline: string; specs: ReviewMeta["specs"] }) {
  const [split, setSplit] = useState(50);
  const box = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const setFrom = (clientX: number) => {
    const r = box.current!.getBoundingClientRect();
    let p = ((clientX - r.left) / r.width) * 100;
    for (const snap of [0, 50, 100]) if (Math.abs(p - snap) < 6) p = snap; // magnetic detents
    setSplit(Math.max(0, Math.min(100, p)));
  };
  const winner = (s: ReviewMeta["specs"][number]) => (s.ours === s.theirs ? 0 : (s.ours > s.theirs) === s.higherIsBetter ? 1 : -1);

  const row = (side: "ours" | "theirs") => (
    <div className="cmp-layer" data-side={side}>
      <div className="cmp-title"><span className="hud">{side === "ours" ? "Reviewed" : "Baseline"}</span><strong>{side === "ours" ? product : baseline}</strong></div>
      {specs.map((s) => {
        const max = Math.max(Math.abs(s.ours), Math.abs(s.theirs)) || 1;
        const v = s[side];
        const w = winner(s);
        const good = side === "ours" ? w === 1 : w === -1;
        return (
          <div key={s.label} className="cmp-row">
            <span className="cmp-label">{s.label}</span>
            <span className="cmp-bar"><span style={{ width: `${(Math.abs(v) / max) * 100}%`, background: good ? "var(--good)" : "var(--line-strong)" }} /></span>
            <span className="cmp-val tabnum">{v.toLocaleString("en-US")} {s.unit}</span>
          </div>
        );
      })}
    </div>
  );

  if (!specs.length) return null;
  return (
    <section aria-label="Spec comparison" style={{ margin: "40px 0" }}>
      <div className="row between" style={{ marginBottom: 10 }}>
        <span className="kicker">1-to-1 spec comparator</span>
        <span className="hud">Drag the handle · ← → keys</span>
      </div>
      <div
        ref={box}
        className="cmp"
        onPointerDown={(e) => { dragging.current = true; (e.target as HTMLElement).setPointerCapture?.(e.pointerId); setFrom(e.clientX); }}
        onPointerMove={(e) => dragging.current && setFrom(e.clientX)}
        onPointerUp={() => (dragging.current = false)}
      >
        {row("theirs")}
        <div className="cmp-clip" style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}>{row("ours")}</div>
        <div
          className="cmp-handle" style={{ left: `${split}%` }} role="slider" tabIndex={0} aria-label="Comparison split" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(split)}
          onKeyDown={(e) => { if (e.key === "ArrowLeft") setSplit((s) => Math.max(0, s - 5)); if (e.key === "ArrowRight") setSplit((s) => Math.min(100, s + 5)); }}
        ><span>⟷</span></div>
      </div>
      <div className="table-scroll"><table className="table" style={{ marginTop: 12 }}>
        <thead><tr><th>Metric</th><th>{product}</th><th>{baseline}</th><th>Edge</th></tr></thead>
        <tbody>{specs.map((s) => { const w = winner(s); return (
          <tr key={s.label}><td>{s.label}</td><td>{s.ours} {s.unit}</td><td>{s.theirs} {s.unit}</td>
            <td style={{ color: w === 1 ? "var(--good)" : w === -1 ? "var(--bad)" : "var(--ink-dim)" }}>{w === 1 ? "Reviewed" : w === -1 ? "Baseline" : "Tie"}</td></tr>); })}
        </tbody>
      </table></div>
    </section>
  );
}
