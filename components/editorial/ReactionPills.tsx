"use client";
import { useState } from "react";

const LABELS: Record<string, string> = { insightful: "Insightful", fire: "Fire", bookmark: "Saving this", disagree: "Not convinced" };

export default function ReactionPills({ postId, initial }: { postId: string; initial: Record<string, number> }) {
  const [counts, setCounts] = useState(initial);
  const [mine, setMine] = useState<string[]>([]);
  async function react(r: string) {
    if (mine.includes(r)) return;
    setMine((m) => [...m, r]);
    const res = await fetch("/api/editorial/reactions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ postId, reaction: r }) });
    if (res.ok) setCounts((await res.json()).counts);
  }
  return (
    <div className="row" aria-label="Reader reactions" style={{ margin: "32px 0" }}>
      <span className="hud" style={{ marginRight: 4 }}>React</span>
      {Object.entries(LABELS).map(([k, label]) => (
        <button key={k} className="pill" aria-pressed={mine.includes(k)} onClick={() => react(k)}>
          {label} <span className="tabnum" style={{ opacity: 0.7 }}>{counts[k] ?? 0}</span>
        </button>
      ))}
    </div>
  );
}
