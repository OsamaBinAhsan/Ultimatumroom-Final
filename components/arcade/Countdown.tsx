"use client";
import { useEffect, useState } from "react";

/** Live countdown to a UTC instant (the weekly board close). */
export default function Countdown({ to, label = "Boards close in" }: { to: string; label?: string }) {
  const target = new Date(to).getTime();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const first = setTimeout(() => setNow(Date.now()), 0);
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => { clearTimeout(first); clearInterval(t); };
  }, []);
  const left = Math.max(0, target - (now ?? target));
  const d = Math.floor(left / 86_400_000), h = Math.floor(left / 3_600_000) % 24, m = Math.floor(left / 60_000) % 60, s = Math.floor(left / 1000) % 60;
  const parts: [string, number][] = [["d", d], ["h", h], ["m", m], ["s", s]];
  return (
    <div className="countdown" aria-live="off">
      <span className="hud dim">{label}</span>
      <div className="countdown-digits tabnum" suppressHydrationWarning>
        {parts.map(([u, v]) => (
          <span key={u}><b>{now === null ? "--" : String(v).padStart(2, "0")}</b><i>{u}</i></span>
        ))}
      </div>
      <span className="hud dim">Sunday 23:59:59 UTC</span>
    </div>
  );
}
