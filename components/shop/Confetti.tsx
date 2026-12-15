"use client";
import { useEffect, useRef } from "react";

/** Lightweight canvas confetti burst (no dependency). */
export default function Confetti({ colors = ["#eab308", "#00f0ff", "#ff0077", "#ffffff"] }: { colors?: string[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const c = ref.current!, ctx = c.getContext("2d")!;
    c.width = window.innerWidth; c.height = window.innerHeight;
    const parts = Array.from({ length: 160 }, () => ({ x: c.width / 2, y: c.height / 2, vx: (Math.random() - 0.5) * 18, vy: -Math.random() * 16 - 4, r: Math.random() * Math.PI, s: 4 + Math.random() * 6, col: colors[Math.floor(Math.random() * colors.length)] }));
    let raf = 0, t = 0;
    const tick = () => {
      t++;
      ctx.clearRect(0, 0, c.width, c.height);
      for (const p of parts) { p.vy += 0.45; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += 0.2; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.col; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); }
      if (t < 140) raf = requestAnimationFrame(tick); else ctx.clearRect(0, 0, c.width, c.height);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [colors]);
  return <canvas ref={ref} aria-hidden style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 95 }} />;
}
