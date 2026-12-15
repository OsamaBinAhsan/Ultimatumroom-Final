"use client";
import { useEffect, useRef } from "react";

/**
 * Programmatic display ad container. Renders an AdSense unit when
 * NEXT_PUBLIC_ADSENSE_CLIENT and a slot id are configured; otherwise renders
 * nothing in production (and a labelled placeholder in development).
 * Fixed min-height prevents layout shift (CLS budget ≤ 0.05).
 */
export default function AdSlot({ slot, format = "auto", minHeight = 250 }: { slot?: string; format?: string; minHeight?: number }) {
  const client = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
  const pushed = useRef(false);
  useEffect(() => {
    if (!client || !slot || pushed.current) return;
    pushed.current = true;
    if (!document.querySelector("script[data-ur-adsense]")) {
      const s = document.createElement("script");
      s.async = true; s.dataset.urAdsense = "1"; s.crossOrigin = "anonymous";
      s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`;
      document.head.appendChild(s);
    }
    try { ((window as unknown as { adsbygoogle: unknown[] }).adsbygoogle = (window as unknown as { adsbygoogle: unknown[] }).adsbygoogle || []).push({}); } catch { /* blocked */ }
  }, [client, slot]);
  if (!client || !slot) {
    return process.env.NODE_ENV === "production" ? null : <div className="ad-slot" style={{ minHeight }}>Ad slot · configure NEXT_PUBLIC_ADSENSE_CLIENT</div>;
  }
  return (
    <div style={{ minHeight }} aria-label="Advertisement">
      <ins className="adsbygoogle" style={{ display: "block", minHeight }} data-ad-client={client} data-ad-slot={slot} data-ad-format={format} data-full-width-responsive="true" />
    </div>
  );
}
