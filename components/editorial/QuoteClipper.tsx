"use client";
import { useEffect, useState } from "react";

/** 1-click social quote clipper: select text in the article to copy or share it with attribution. */
export default function QuoteClipper({ title, url }: { title: string; url: string }) {
  const [pos, setPos] = useState<{ x: number; y: number; text: string } | null>(null);
  const [done, setDone] = useState("");

  useEffect(() => {
    const onUp = () => {
      setTimeout(() => {
        const sel = window.getSelection();
        const text = sel?.toString().trim() ?? "";
        const anchor = sel?.anchorNode?.parentElement;
        if (!sel || text.length < 12 || text.length > 400 || !anchor?.closest("[data-quote-source]")) { setPos(null); return; }
        const r = sel.getRangeAt(0).getBoundingClientRect();
        setPos({ x: r.left + r.width / 2, y: r.top + window.scrollY - 48, text });
        setDone("");
      }, 0);
    };
    document.addEventListener("mouseup", onUp);
    document.addEventListener("touchend", onUp);
    return () => { document.removeEventListener("mouseup", onUp); document.removeEventListener("touchend", onUp); };
  }, []);

  if (!pos) return null;
  const quote = `“${pos.text}” — ${title}, UltimatumRoom`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(`${quote} ${url}`); setDone("Copied"); } catch { setDone("Copy failed"); }
  };
  const share = async () => {
    if (navigator.share) { try { await navigator.share({ text: quote, url }); } catch { /* cancelled */ } }
    else window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(quote)}&url=${encodeURIComponent(url)}`, "_blank", "noopener");
  };
  return (
    <div role="toolbar" aria-label="Share quote" style={{ position: "absolute", left: pos.x, top: pos.y, transform: "translateX(-50%)", zIndex: 50, display: "flex", border: "1px solid var(--accent)", background: "var(--surface-2)" }}>
      <button className="btn btn-sm" style={{ border: 0 }} onMouseDown={(e) => e.preventDefault()} onClick={copy}>{done || "Copy quote"}</button>
      <button className="btn btn-sm" style={{ border: 0, borderLeft: "1px solid var(--line-strong)" }} onMouseDown={(e) => e.preventDefault()} onClick={share}>Share</button>
    </div>
  );
}
