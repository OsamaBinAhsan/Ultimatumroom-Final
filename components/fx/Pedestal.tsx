"use client";
import { useEffect, useRef } from "react";

export interface PedestalItem { slot: string | null; name: string; primary: string; accent: string; particle?: string }

/** Shop: 360° cosmetic inspect pedestal. Drag to rotate (with inertia); renders a lit, rotating wireframe of the item. */
export default function Pedestal({ item }: { item: PedestalItem | null }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const itemRef = useRef(item);
  useEffect(() => { itemRef.current = item; }, [item]);

  useEffect(() => {
    const c = ref.current!;
    const ctx = c.getContext("2d")!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let raf = 0, angle = 0.6, vel = 0.01, dragX: number | null = null, t = 0;
    const resize = () => { const r = c.getBoundingClientRect(); c.width = r.width * dpr; c.height = r.height * dpr; };

    // Simple 3D models: a ship (skins), a ring of sparks (juice), a gear (gear), a speaker cone (audio).
    function model(slot: string | null): [number, number, number][][] {
      const lines: [number, number, number][][] = [];
      if (slot === "GAME_GEAR") {
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2, b = ((i + 0.5) / 12) * Math.PI * 2;
          for (const z of [-12, 12]) lines.push([[Math.cos(a) * 60, Math.sin(a) * 60, z], [Math.cos(a) * 78, Math.sin(a) * 78, z], [Math.cos(b) * 78, Math.sin(b) * 78, z], [Math.cos(b) * 60, Math.sin(b) * 60, z]]);
          lines.push([[Math.cos(a) * 78, Math.sin(a) * 78, -12], [Math.cos(a) * 78, Math.sin(a) * 78, 12]]);
        }
        const ring: [number, number, number][] = [];
        for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2; ring.push([Math.cos(a) * 24, Math.sin(a) * 24, 0]); }
        lines.push(ring);
      } else if (slot === "AUDIO_THEME") {
        for (let k = 0; k < 5; k++) {
          const ring: [number, number, number][] = [];
          const rr = 20 + k * 15, z = -k * 12;
          for (let i = 0; i <= 32; i++) { const a = (i / 32) * Math.PI * 2; ring.push([Math.cos(a) * rr, Math.sin(a) * rr, z]); }
          lines.push(ring);
        }
        for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; lines.push([[Math.cos(a) * 20, Math.sin(a) * 20, 0], [Math.cos(a) * 80, Math.sin(a) * 80, -48]]); }
      } else if (slot === "ACTION_JUICE") {
        for (let i = 0; i < 40; i++) {
          const a = i * 2.39996, r = 20 + (i % 7) * 10, z = ((i * 37) % 60) - 30;
          lines.push([[Math.cos(a) * r, Math.sin(a) * r, z], [Math.cos(a) * (r + 14), Math.sin(a) * (r + 14), z]]);
        }
      } else {
        const nose: [number, number, number] = [0, -80, 0];
        const l: [number, number, number] = [-55, 55, 0], r: [number, number, number] = [55, 55, 0], top: [number, number, number] = [0, 30, 22], bot: [number, number, number] = [0, 30, -22];
        lines.push([nose, l, top, nose, r, top], [nose, bot, l], [bot, r], [l, [0, 30, 0], r]);
      }
      return lines;
    }

    const draw = () => {
      t++;
      if (dragX === null) { angle += vel; vel += (0.008 - vel) * 0.02; }
      const w = c.width, h = c.height, it = itemRef.current;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.translate(w / 2, h / 2 - 10 * dpr);
      ctx.scale(dpr * Math.min(w, h) / dpr / 260, dpr * Math.min(w, h) / dpr / 260);
      // pedestal
      ctx.strokeStyle = "rgba(234,179,8,0.35)"; ctx.lineWidth = 1;
      for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse(0, 105 + k * 8, 95 - k * 6, 18 - k * 2, 0, 0, Math.PI * 2); ctx.stroke(); }
      if (!it) { raf = requestAnimationFrame(draw); return; }
      const cos = Math.cos(angle), sin = Math.sin(angle), tilt = 0.35, ct = Math.cos(tilt), st = Math.sin(tilt);
      const bob = Math.sin(t / 40) * 4;
      const proj = ([x, y, z]: [number, number, number]) => {
        const x1 = x * cos + z * sin, z1 = -x * sin + z * cos;
        const y1 = y * ct - z1 * st, z2 = y * st + z1 * ct;
        const p = 300 / (300 + z2);
        return [x1 * p, (y1 + bob) * p, z2] as const;
      };
      ctx.lineWidth = 2;
      ctx.shadowBlur = 16; ctx.shadowColor = it.primary;
      for (const poly of model(it.slot)) {
        ctx.beginPath();
        poly.forEach((pt, i) => { const [x, y] = proj(pt); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
        const depth = proj(poly[0])[2];
        ctx.strokeStyle = depth > 0 ? it.accent : it.primary;
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
      raf = requestAnimationFrame(draw);
    };
    const down = (e: PointerEvent) => { dragX = e.clientX; c.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => { if (dragX === null) return; const d = (e.clientX - dragX) * 0.01; angle += d; vel = d; dragX = e.clientX; };
    const up = () => { dragX = null; };
    resize();
    window.addEventListener("resize", resize);
    c.addEventListener("pointerdown", down); c.addEventListener("pointermove", move); c.addEventListener("pointerup", up);
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, []);

  return <canvas ref={ref} aria-label="Drag to rotate the item" style={{ width: "100%", height: "100%", display: "block", cursor: "grab", touchAction: "pan-y" }} />;
}
