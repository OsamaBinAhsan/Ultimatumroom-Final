"use client";
import { useState } from "react";
import type { FashionMeta, ScentNote } from "@/lib/posts";

const TIERS = [
  { key: "top", label: "Top notes", window: "0–30 min", width: 46 },
  { key: "heart", label: "Heart notes", window: "1–4 hrs", width: 72 },
  { key: "base", label: "Base notes", window: "4–12 hrs", width: 100 },
] as const;

/** Interactive 3-tier fragrance evaporation pyramid. Hover or tap a tier to see its molecules and timeline. */
export default function ScentPyramid({ pyramid }: { pyramid: NonNullable<FashionMeta["scentPyramid"]> }) {
  const [active, setActive] = useState<"top" | "heart" | "base">("heart");
  const notes: ScentNote[] = pyramid[active] ?? [];
  const tier = TIERS.find((t) => t.key === active)!;
  return (
    <section className="pyramid" aria-label="Scent evaporation pyramid">
      <div className="row between"><span className="kicker">Evaporation pyramid</span><span className="hud">Hover or tap a tier</span></div>
      <div className="pyramid-grid">
        <div className="pyramid-stack" role="tablist">
          {TIERS.map((t) => (
            <button key={t.key} role="tab" aria-selected={active === t.key} className="pyramid-tier" style={{ width: `${t.width}%` }}
              onMouseEnter={() => setActive(t.key)} onFocus={() => setActive(t.key)} onClick={() => setActive(t.key)}>
              <span>{t.label}</span><span className="mono">{t.window}</span>
            </button>
          ))}
        </div>
        <div role="tabpanel" className="pyramid-panel">
          <div className="serif" style={{ fontSize: 28 }}>{tier.label}</div>
          <div className="timeline" aria-label={`Evaporates ${tier.window}`}>
            {TIERS.map((t) => <span key={t.key} className={t.key === active ? "on" : ""} style={{ flex: t.key === "top" ? 1 : t.key === "heart" ? 3 : 8 }}>{t.window}</span>)}
          </div>
          <ul style={{ listStyle: "none", padding: 0, margin: "14px 0 0" }}>
            {notes.map((n) => (
              <li key={n.note} style={{ padding: "10px 0", borderTop: "1px solid var(--line)" }}>
                <div className="row between"><strong>{n.note}</strong>{n.molecule && <span className="mono" style={{ textTransform: "none" }}>{n.molecule}</span>}</div>
                {n.descriptor && <div className="dim" style={{ fontSize: 15 }}>{n.descriptor}</div>}
              </li>
            ))}
            {notes.length === 0 && <li className="dim">No notes listed for this tier.</li>}
          </ul>
        </div>
      </div>
    </section>
  );
}
