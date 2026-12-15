"use client";
import { useRef, useState } from "react";
import type { FashionMeta } from "@/lib/posts";

/** Shoppable style grid carousel: inspect each garment/product, then click through to the retailer. */
export default function StyleGrid({ items }: { items: FashionMeta["styleGrid"] }) {
  const [sel, setSel] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  if (!items?.length) return null;
  const go = (d: number) => {
    const i = (sel + d + items.length) % items.length;
    setSel(i);
    track.current?.children[i]?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  };
  const it = items[sel];
  return (
    <section aria-label="Shoppable style grid" style={{ margin: "40px 0" }}>
      <div className="row between" style={{ marginBottom: 12 }}>
        <span className="kicker">The edit · {items.length} pieces</span>
        <div className="row"><button className="btn btn-sm" onClick={() => go(-1)} aria-label="Previous">←</button><button className="btn btn-sm" onClick={() => go(1)} aria-label="Next">→</button></div>
      </div>
      <div className="style-track" ref={track}>
        {items.map((x, i) => (
          <button key={x.name} className="style-tile" aria-pressed={i === sel} onClick={() => setSel(i)}>
            <span className="swatch" style={{ background: x.swatch }} />
            <span className="mono" style={{ textTransform: "none" }}>{String(i + 1).padStart(2, "0")}</span>
            <strong>{x.name}</strong>
          </button>
        ))}
      </div>
      <div className="style-inspect">
        <span className="swatch" style={{ background: it.swatch, width: 64, height: 64 }} />
        <div style={{ flex: 1 }}>
          <div className="hud">{it.brand}</div>
          <div className="serif" style={{ fontSize: 24 }}>{it.name}</div>
          <p className="dim" style={{ margin: "4px 0 0" }}>{it.note}</p>
        </div>
        <div style={{ textAlign: "right" }}>
          {it.priceLabel && <div className="mono" style={{ fontSize: 14 }}>{it.priceLabel}</div>}
          {it.url ? <a className="btn btn-solid btn-sm" href={it.url} target="_blank" rel="sponsored nofollow noopener" style={{ marginTop: 8 }}>Shop ↗</a> : <span className="hud">Shop link soon</span>}
        </div>
      </div>
    </section>
  );
}
