"use client";
import { useMemo, useState } from "react";
import PostCard, { type CardData } from "./PostCard";

export interface FilterGroup { key: string; label: string; options?: string[]; match?: "exact" | "min" }

/** Filter pills over server-rendered card data (category, stars, prep time, season...). */
export default function FilterGrid({ cards, groups, layout = "magazine", empty = "Nothing matches those filters yet." }: { cards: CardData[]; groups: FilterGroup[]; layout?: "magazine" | "even"; empty?: string }) {
  const [sel, setSel] = useState<Record<string, string>>({});
  const opts = useMemo(() => groups.map((g) => ({ ...g, options: g.options ?? [...new Set(cards.map((c) => c.facets[g.key]).filter(Boolean))].sort() })), [groups, cards]);
  const shown = cards.filter((c) => Object.entries(sel).every(([k, v]) => {
    const g = groups.find((x) => x.key === k);
    return g?.match === "min" ? Number(c.facets[k] ?? 0) >= Number(v) : c.facets[k] === v;
  }));
  return (
    <div>
      {opts.map((g) => g.options.length > 0 && (
        <div key={g.key} className="row" role="toolbar" aria-label={g.label} style={{ marginBottom: 10 }}>
          <span className="hud" style={{ minWidth: 90 }}>{g.label}</span>
          <button className="pill" aria-pressed={!sel[g.key]} onClick={() => setSel((s) => { const rest = { ...s }; delete rest[g.key]; return rest; })}>All</button>
          {g.options.map((o) => (
            <button key={o} className="pill" aria-pressed={sel[g.key] === o} onClick={() => setSel((s) => ({ ...s, [g.key]: o }))}>
              {g.match === "min" ? `${o}★ +` : o}
            </button>
          ))}
        </div>
      ))}
      {shown.length === 0 ? <div className="empty" style={{ marginTop: 16 }}>{empty}</div> : (
        <div className="tile-grid" style={{ marginTop: 18 }}>
          {shown.map((c, i) => (
            <div key={c.id} className={layout === "magazine" && i === 0 ? "span-8" : "span-4"}>
              <PostCard card={c} big={layout === "magazine" && i === 0} />
            </div>
          ))}
          {fill(shown.length, layout).map((k) => <div key={k} className="span-4" aria-hidden />)}
        </div>
      )}
    </div>
  );
}

function fill(count: number, layout: string) {
  const units = count * 4 + (layout === "magazine" && count > 0 ? 4 : 0);
  const rem = (12 - (units % 12)) % 12;
  return Array.from({ length: rem / 4 }, (_, i) => `f${i}`);
}
