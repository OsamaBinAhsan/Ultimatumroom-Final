"use client";
import { useRef } from "react";
import { sfx } from "@/lib/audio";

/** "Oracle Relic" 3D tilt card: cursor-tracked tilt, colour-dodge specular sheen, procedural hover click. */
export default function RelicCard({ children, accent = "var(--accent)", className = "", style }: { children: React.ReactNode; accent?: string; className?: string; style?: React.CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  const onMove = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || e.pointerType === "touch") return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--rx", `${(0.5 - y) * 10}deg`);
    el.style.setProperty("--ry", `${(x - 0.5) * 14}deg`);
    el.style.setProperty("--mx", `${x * 100}%`);
    el.style.setProperty("--my", `${y * 100}%`);
  };
  const reset = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  };
  return (
    <div className="relic-perspective" style={{ perspective: 900, height: "100%" }}>
      <div
        ref={ref}
        className={`relic ${className}`}
        onPointerMove={onMove}
        onPointerEnter={() => sfx("click")}
        onPointerLeave={reset}
        style={{ ["--relic-accent" as string]: accent, ...style }}
      >
        {children}
        <span className="relic-sheen" aria-hidden />
      </div>
    </div>
  );
}
