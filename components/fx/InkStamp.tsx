"use client";
import { useEffect, useRef, useState } from "react";
import { noise } from "@/lib/audio";

/** Recipes hero: skeuomorphic mechanical stamp. Click/tap to stamp; ink disperses procedurally with tactile recoil. */
export default function InkStamp({ word = "TESTED" }: { word?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [press, setPress] = useState(0);
  const stamps = useRef<{ x: number; y: number; r: number; age: number; seed: number }[]>([]);

  useEffect(() => {
    const c = ref.current!;
    const ctx = c.getContext("2d")!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let raf = 0;
    const resize = () => { const r = c.getBoundingClientRect(); c.width = r.width * dpr; c.height = r.height * dpr; };
    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = c.width / dpr, h = c.height / dpr;
      ctx.clearRect(0, 0, w, h);
      for (const s of stamps.current) {
        s.age = Math.min(1, s.age + 0.04);
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.r);
        ctx.globalAlpha = 0.85;
        ctx.strokeStyle = "#f2b33d"; ctx.lineWidth = 4;
        ctx.strokeRect(-110, -40, 220, 80);
        ctx.fillStyle = "#f2b33d"; ctx.font = "700 34px ui-monospace, monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(word, 0, 2);
        // procedural ink dispersion: speckles bleeding outward as the stamp "settles"
        let seed = s.seed;
        const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
        for (let i = 0; i < 90; i++) {
          const a = rand() * Math.PI * 2, d = 40 + rand() * 90 * s.age;
          ctx.globalAlpha = 0.5 * (1 - d / 140);
          ctx.fillRect(Math.cos(a) * d * 1.4, Math.sin(a) * d * 0.6, 1 + rand() * 2.5, 1 + rand() * 2.5);
        }
        ctx.restore();
      }
      raf = requestAnimationFrame(draw);
    };
    resize();
    if (!stamps.current.length) {
      const r = c.getBoundingClientRect();
      stamps.current = [{ x: r.width * 0.5, y: r.height * 0.5, r: -0.12, age: 0, seed: 7919 }];
    }
    window.addEventListener("resize", resize);
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, [word]);

  const stamp = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    stamps.current = [...stamps.current.slice(-5), { x: e.clientX - r.left, y: e.clientY - r.top, r: (Math.random() - 0.5) * 0.4, age: 0, seed: Math.floor(Math.random() * 1e9) + 1 }];
    setPress((p) => p + 1);
    noise(0.12, 0.2, 400);
  };

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      <canvas ref={ref} onPointerDown={stamp} aria-label="Click to stamp" style={{ width: "100%", height: "100%", display: "block", cursor: "pointer" }} />
      <div key={press} className="stamp-head" aria-hidden />
    </div>
  );
}
