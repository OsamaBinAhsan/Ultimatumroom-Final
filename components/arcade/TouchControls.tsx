"use client";
import { useRef } from "react";
import type { TouchRef } from "@/lib/types/arcade";

/**
 * On-screen controls for phones and tablets. Writes into a shared mutable
 * TouchInput object that the running game reads every tick.
 */
export default function TouchControls({ touchRef, layout, onChange }: { touchRef: TouchRef; layout: "stick" | "lanes"; onChange?: () => void }) {
  const base = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLDivElement>(null);
  const pid = useRef<number | null>(null);

  const moveStick = (e: React.PointerEvent) => {
    const b = base.current!.getBoundingClientRect();
    const r = b.width / 2;
    let dx = (e.clientX - (b.left + r)) / r, dy = (e.clientY - (b.top + r)) / r;
    const len = Math.hypot(dx, dy);
    if (len > 1) { dx /= len; dy /= len; }
    touchRef.current.x = dx; touchRef.current.y = dy;
    knob.current!.style.transform = `translate(${dx * r * 0.6}px, ${dy * r * 0.6}px)`;
    onChange?.();
  };
  const endStick = () => {
    pid.current = null;
    touchRef.current.x = 0; touchRef.current.y = 0;
    if (knob.current) knob.current.style.transform = "";
    onChange?.();
  };
  const btn = (key: "a" | "b") => ({
    onPointerDown: (e: React.PointerEvent) => { e.preventDefault(); touchRef.current[key] = true; onChange?.(); },
    onPointerUp: () => { touchRef.current[key] = false; onChange?.(); },
    onPointerCancel: () => { touchRef.current[key] = false; onChange?.(); },
    onPointerLeave: () => { touchRef.current[key] = false; onChange?.(); },
  });

  if (layout === "lanes") {
    return (
      <div className="touch-lanes" aria-hidden>
        {[0, 1, 2, 3].map((l) => (
          <button key={l} type="button" tabIndex={-1}
            onPointerDown={(e) => { e.preventDefault(); touchRef.current.lanes[l] = true; }}
            onPointerUp={() => { touchRef.current.lanes[l] = false; }} onPointerCancel={() => { touchRef.current.lanes[l] = false; }} onPointerLeave={() => { touchRef.current.lanes[l] = false; }}>
            {"DFJK"[l]}
          </button>
        ))}
      </div>
    );
  }
  return (
    <div className="touch-pad" aria-hidden>
      <div ref={base} className="touch-stick"
        onPointerDown={(e) => { pid.current = e.pointerId; (e.target as HTMLElement).setPointerCapture(e.pointerId); moveStick(e); }}
        onPointerMove={(e) => { if (pid.current === e.pointerId) moveStick(e); }}
        onPointerUp={endStick} onPointerCancel={endStick}>
        <div ref={knob} className="touch-knob" />
      </div>
      <div className="touch-buttons">
        <button type="button" tabIndex={-1} className="touch-b" {...btn("b")}>B</button>
        <button type="button" tabIndex={-1} className="touch-a" {...btn("a")}>A</button>
      </div>
    </div>
  );
}
