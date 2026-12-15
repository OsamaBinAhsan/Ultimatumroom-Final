"use client";
import { useEffect, useRef } from "react";

/** Reviews hero: HiDPI infinite zoom/pan coordinate canvas ("stress-test spec grid"). Wheel/pinch to zoom, drag to pan. */
export default function SpecGrid({ labels = [] as string[] }: { labels?: string[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const ctx = c.getContext("2d")!;
    const view = { x: 0, y: 0, z: 1 };
    let raf = 0, drag: { x: number; y: number } | null = null, t = 0;
    const pts = labels.map((l, i) => ({ l, x: (i * 377) % 1200 - 600, y: ((i * 613) % 700) - 350 }));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const resize = () => { const r = c.getBoundingClientRect(); c.width = r.width * dpr; c.height = r.height * dpr; };
    const draw = () => {
      t += 1;
      const w = c.width, h = c.height;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = "#0a0b0d"; ctx.fillRect(0, 0, w, h);
      ctx.setTransform(dpr * view.z, 0, 0, dpr * view.z, w / 2 - view.x * view.z * dpr, h / 2 - view.y * view.z * dpr);
      const step = [10, 50, 250, 1250].find((s) => s * view.z > 22) ?? 1250;
      const left = view.x - w / 2 / dpr / view.z, right = view.x + w / 2 / dpr / view.z, top = view.y - h / 2 / dpr / view.z, bottom = view.y + h / 2 / dpr / view.z;
      ctx.lineWidth = 1 / view.z / dpr;
      for (let pass = 0; pass < 2; pass++) {
        const s = pass === 0 ? step : step * 5;
        ctx.strokeStyle = pass === 0 ? "rgba(255,255,255,0.05)" : "rgba(255,107,0,0.22)";
        ctx.beginPath();
        for (let x = Math.floor(left / s) * s; x < right; x += s) { ctx.moveTo(x, top); ctx.lineTo(x, bottom); }
        for (let y = Math.floor(top / s) * s; y < bottom; y += s) { ctx.moveTo(left, y); ctx.lineTo(right, y); }
        ctx.stroke();
      }
      ctx.font = `${11 / view.z}px ui-monospace, monospace`;
      for (const p of pts) {
        const pulse = 3 + Math.sin((t + p.x) / 20) * 1.5;
        ctx.fillStyle = "#ff6b00"; ctx.beginPath(); ctx.arc(p.x, p.y, pulse / view.z, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(233,237,245,0.8)"; ctx.fillText(p.l.toUpperCase(), p.x + 8 / view.z, p.y - 6 / view.z);
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = "rgba(255,107,0,0.9)"; ctx.font = `${11 * dpr}px ui-monospace, monospace`;
      ctx.fillText(`X ${view.x.toFixed(0)}  Y ${view.y.toFixed(0)}  ZOOM ${view.z.toFixed(2)}×`, 14 * dpr, h - 14 * dpr);
      raf = requestAnimationFrame(draw);
    };
    const wheel = (e: WheelEvent) => { e.preventDefault(); view.z = Math.min(8, Math.max(0.15, view.z * Math.exp(-e.deltaY * 0.0015))); };
    const down = (e: PointerEvent) => { drag = { x: e.clientX, y: e.clientY }; c.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => { if (!drag) return; view.x -= (e.clientX - drag.x) / view.z; view.y -= (e.clientY - drag.y) / view.z; drag = { x: e.clientX, y: e.clientY }; };
    const up = () => { drag = null; };
    resize();
    window.addEventListener("resize", resize);
    c.addEventListener("wheel", wheel, { passive: false });
    c.addEventListener("pointerdown", down); c.addEventListener("pointermove", move); c.addEventListener("pointerup", up);
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); c.removeEventListener("wheel", wheel); };
  }, [labels]);
  return <canvas ref={ref} aria-label="Interactive spec grid: drag to pan, scroll to zoom" style={{ width: "100%", height: "100%", display: "block", cursor: "grab", touchAction: "none" }} />;
}
