"use client";
import { useEffect, useRef } from "react";

/**
 * One animated backdrop per section, drawn on a 2D canvas behind the top of every page.
 * Each section has its own mood; all share the same frame, fade and pointer response, so the
 * site feels like one place with different rooms. Pauses off screen and in hidden tabs,
 * and rests on a single still frame under reduced motion.
 */
export type AmbientKind = "core" | "arcade" | "shop" | "reviews" | "recipes" | "news" | "blogs" | "fashion";

type P = { x: number; y: number; vx: number; vy: number; s: number; a: number; h: number; w?: string; r?: number; px?: number; py?: number };
type Ctx = { g: CanvasRenderingContext2D; w: number; h: number; t: number; dt: number; mx: number; my: number; on: boolean; ps: P[]; font: string; mono: string };

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];

const WIRE = ["BREAKING", "LIVE", "UPDATE", "SOURCED", "DISPATCH", "UTC", "WIRE", "CONFIRMED", "DEVELOPING", "FILED"];
const DREAM = ["drift", "notes", "maybe", "wander", "later", "listen", "slow down", "write it", "half-awake", "ideas", "why not", "soft", "pages", "midnight"];
const NOTES = ["bergamot", "neroli", "pink pepper", "iris", "vetiver", "cedar", "amber", "musk", "fig leaf", "tonka"];
const PRISM = ["#ff4d4d", "#ff9a3d", "#ffd84d", "#5ee08a", "#3fd0ff", "#4d7dff"];

function seed(k: AmbientKind, c: Ctx) {
  const { w, h } = c;
  const n = { core: 70, arcade: 260, shop: 0, reviews: 26, recipes: 46, news: 7, blogs: 16, fashion: 22 }[k];
  c.ps = Array.from({ length: n }, (_, i) => {
    const p: P = { x: rand(0, w), y: rand(0, h), vx: 0, vy: 0, s: rand(0.5, 1), a: rand(0, 1), h: Math.random() };
    if (k === "news") { p.y = h * (0.12 + i * 0.13); p.vx = (i % 2 ? -1 : 1) * rand(14, 34); p.w = Array.from({ length: 6 }, () => pick(WIRE)).join("   ·   ") + "   ·   "; }
    if (k === "blogs") { p.w = pick(DREAM); p.y = rand(-h, h); p.r = rand(-0.3, 0.3); }
    if (k === "fashion") { p.w = pick(NOTES); p.y = rand(h * 0.2, h * 1.1); }
    if (k === "reviews") { p.w = (rand(0.1, 99)).toFixed(rand(0, 1) > 0.5 ? 1 : 2) + pick([" ms", " dB", " g", " mm", " h", "%"]); p.a = -1; }
    return p;
  });
}

function frame(k: AmbientKind, c: Ctx) {
  const { g, w, h, t, dt, mx, my, on } = c;
  g.clearRect(0, 0, w, h);
  switch (k) {
    case "core": {
      // gold dust rising past a slow brand ring
      const cx = w * 0.82, cy = h * 0.34, R = Math.min(w, h) * 0.26;
      g.lineWidth = 1.2;
      for (let i = 0; i < 3; i++) {
        g.strokeStyle = `rgba(201,164,90,${0.16 - i * 0.04})`;
        g.setLineDash([2 + i * 6, 10 + i * 8]);
        g.lineDashOffset = -t * (18 + i * 9) * (i % 2 ? -1 : 1);
        g.beginPath(); g.arc(cx, cy, R + i * 34, 0, Math.PI * 2); g.stroke();
      }
      g.setLineDash([]);
      for (const p of c.ps) {
        p.y -= (8 + p.s * 16) * dt; p.x += Math.sin(t * 0.6 + p.h * 9) * 6 * dt;
        if (on) { const dx = p.x - mx, dy = p.y - my, d = Math.hypot(dx, dy); if (d < 120) { p.x += (dx / d) * 40 * dt; p.y += (dy / d) * 40 * dt; } }
        if (p.y < -10) { p.y = h + 10; p.x = rand(0, w); }
        const tw = 0.35 + 0.35 * Math.sin(t * 2 + p.h * 20);
        g.fillStyle = `rgba(230,200,130,${tw * p.s})`;
        g.beginPath(); g.arc(p.x, p.y, 0.8 + p.s * 1.6, 0, Math.PI * 2); g.fill();
      }
      break;
    }
    case "arcade": {
      // a neon swarm that flows through a moving field and gathers round the pointer
      g.globalCompositeOperation = "lighter";
      for (const p of c.ps) {
        const ang = Math.sin(p.x * 0.004 + t * 0.4) * 2 + Math.cos(p.y * 0.005 - t * 0.3) * 2 + p.h;
        let ax = Math.cos(ang) * 30, ay = Math.sin(ang) * 30;
        if (on) {
          const dx = mx - p.x, dy = my - p.y, d = Math.max(30, Math.hypot(dx, dy));
          if (d < 260) { ax += (dx / d) * 160 - (dy / d) * 120; ay += (dy / d) * 160 + (dx / d) * 120; }
        }
        p.vx = p.vx * 0.94 + ax * dt * 3; p.vy = p.vy * 0.94 + ay * dt * 3;
        const ox = p.x, oy = p.y;
        p.x += p.vx * dt * 6; p.y += p.vy * dt * 6;
        if (p.x < -20) p.x = w + 20; if (p.x > w + 20) p.x = -20; if (p.y < -20) p.y = h + 20; if (p.y > h + 20) p.y = -20;
        if (Math.abs(p.x - ox) > 60 || Math.abs(p.y - oy) > 60) continue;
        const cyan = p.h > 0.35;
        const glow = 0.25 + 0.5 * (0.5 + 0.5 * Math.sin(t * 3 + p.h * 30));
        g.strokeStyle = cyan ? `rgba(46,230,255,${glow * p.s})` : `rgba(255,79,163,${glow * p.s})`;
        g.lineWidth = 1 + p.s * 1.4; g.lineCap = "round";
        g.beginPath(); g.moveTo(ox - (p.x - ox) * 7, oy - (p.y - oy) * 7); g.lineTo(p.x, p.y); g.stroke();
        g.fillStyle = cyan ? `rgba(160,245,255,${glow})` : `rgba(255,170,210,${glow})`;
        g.beginPath(); g.arc(p.x, p.y, 1.2 + p.s, 0, Math.PI * 2); g.fill();
      }
      g.globalCompositeOperation = "source-over";
      break;
    }
    case "shop": {
      // a slow prism: white light in, a fanned spectrum out
      const narrow = w < 700, cx = narrow ? w * 0.84 : w * 0.74, cy = narrow ? 34 : Math.min(h * 0.17, 150), s = narrow ? 22 : Math.min(w, h) * 0.1;
      const rot = Math.sin(t * 0.25) * 0.12 + (on ? (my / h - 0.5) * 0.25 : 0);
      const pts = [0, 1, 2].map((i) => { const a = rot - Math.PI / 2 + (i * Math.PI * 2) / 3; return [cx + Math.cos(a) * s, cy + Math.sin(a) * s] as const; });
      const inY = cy + Math.sin(t * 0.5) * 8;
      const hit = [cx - s * 0.45, inY] as const;
      const beam = g.createLinearGradient(narrow ? w * 0.5 : w * 0.42, inY, hit[0], inY);
      beam.addColorStop(0, "rgba(255,255,255,0)"); beam.addColorStop(1, "rgba(255,255,255,0.7)");
      g.strokeStyle = beam; g.lineWidth = 2.2; g.beginPath(); g.moveTo(narrow ? w * 0.5 : w * 0.42, inY - s * 0.6); g.lineTo(hit[0], hit[1]); g.stroke();
      g.globalCompositeOperation = "lighter";
      const out = [cx + s * 0.42, cy + s * 0.05];
      PRISM.forEach((col, i) => {
        const spread = (i - 2.5) * (0.07 + 0.015 * Math.sin(t * 0.8)) + rot * 0.8 + 0.12;
        const ex = w + 40, ey = out[1] + Math.tan(spread) * (ex - out[0]);
        const gr = g.createLinearGradient(out[0], out[1], ex, ey);
        gr.addColorStop(0, col + "cc"); gr.addColorStop(1, col + "00");
        g.strokeStyle = gr; g.lineWidth = 6 + 3 * Math.sin(t * 1.3 + i);
        g.beginPath(); g.moveTo(out[0], out[1]); g.lineTo(ex, ey); g.stroke();
      });
      g.globalCompositeOperation = "source-over";
      g.fillStyle = "rgba(255,255,255,0.04)"; g.strokeStyle = "rgba(255,255,255,0.55)"; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); g.lineTo(pts[1][0], pts[1][1]); g.lineTo(pts[2][0], pts[2][1]); g.closePath(); g.fill(); g.stroke();
      break;
    }
    case "reviews": {
      // a lab bench: a dot grid, a sweeping scan line and readings that flash as it passes
      const step = 34, sx = w * 0.45 + ((t * 0.12) % 1.2 - 0.1) * w * 0.55;
      for (let x = w * 0.45 + step / 2; x < w; x += step) for (let y = step / 2; y < h; y += step) {
        const d = Math.abs(x - sx), lit = Math.max(0, 1 - d / 140);
        g.fillStyle = lit > 0 ? `rgba(255,122,61,${0.1 + lit * 0.55})` : "rgba(255,255,255,0.05)";
        g.fillRect(x - 1, y - 1, 2 + lit * 2, 2 + lit * 2);
      }
      const gr = g.createLinearGradient(sx - 90, 0, sx, 0);
      gr.addColorStop(0, "rgba(255,122,61,0)"); gr.addColorStop(1, "rgba(255,122,61,0.18)");
      g.fillStyle = gr; g.fillRect(sx - 90, 0, 90, h);
      g.fillStyle = "rgba(255,122,61,0.8)"; g.fillRect(sx, 0, 1.5, h);
      g.font = `11px ${c.mono}`;
      for (const p of c.ps) {
        if (p.a < 0 && Math.abs(p.x - sx) < 6) p.a = 1;
        if (p.a > 0) {
          p.a -= dt * 0.45;
          g.fillStyle = `rgba(255,200,168,${p.a})`; g.fillText(p.w!, p.x + 8, p.y + 4);
          g.strokeStyle = `rgba(255,122,61,${p.a})`; g.strokeRect(p.x - 4, p.y - 4, 8, 8);
          if (p.a <= 0) { p.a = -1; p.x = rand(w * 0.5, w - 80); p.y = rand(20, h * 0.7); }
        }
      }
      break;
    }
    case "recipes": {
      // steam ribbons rising off a hot pan, with saffron sparks; the pointer stirs them
      // steam puffs rise, swell and thin out; saffron sparks drift up between them; the pointer stirs both
      for (const [i, p] of c.ps.entries()) {
        const puff = i < 16;
        p.y -= (puff ? 14 + p.s * 14 : 18 + p.s * 30) * dt;
        p.x += (Math.sin(t * (puff ? 0.5 : 2) + p.h * 12) * (puff ? 14 : 10) + (on ? (mx - p.x) * 0.02 : 0)) * dt;
        if (p.y < -80) { p.y = h + 60; p.x = puff ? rand(w * 0.35, w) : rand(0, w); }
        const life = Math.max(0, Math.min(1, p.y / h));
        if (puff) {
          const r = 30 + (1 - life) * 90 * p.s;
          const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
          gr.addColorStop(0, `rgba(242,236,220,${0.1 * life})`); gr.addColorStop(1, "rgba(242,236,220,0)");
          g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, r, 0, Math.PI * 2); g.fill();
        } else {
          g.fillStyle = `rgba(242,179,61,${life * 0.8 * p.s})`;
          g.beginPath(); g.arc(p.x, p.y, 1 + p.s * 1.8, 0, Math.PI * 2); g.fill();
        }
      }
      break;
    }
    case "news": {
      // the wire: lanes of kinetic type running both ways, one lane in red
      for (const [i, p] of c.ps.entries()) {
        const size = Math.round(h * (i % 3 === 0 ? 0.14 : 0.075));
        g.font = `700 ${size}px ${c.font}`;
        const tw = g.measureText(p.w!).width;
        p.x += p.vx * dt * (on && Math.abs(my - p.y) < size ? 3 : 1);
        if (p.vx > 0 && p.x > 0) p.x -= tw; if (p.vx < 0 && p.x < -tw) p.x += tw;
        const red = i === 2;
        g.fillStyle = red ? "rgba(255,74,61,0.12)" : "rgba(242,236,224,0.035)";
        g.fillText(p.w!, p.x, p.y); g.fillText(p.w!, p.x + tw, p.y);
      }
      break;
    }
    case "blogs": {
      // a crescent moon spilling words that drift down and fade
      const mx0 = w * 0.84, my0 = h * 0.2, R = Math.min(w, h) * 0.09;
      const halo = g.createRadialGradient(mx0, my0, R * 0.5, mx0, my0, R * 4);
      halo.addColorStop(0, "rgba(169,200,255,0.18)"); halo.addColorStop(1, "rgba(169,200,255,0)");
      g.fillStyle = halo; g.fillRect(0, 0, w, h);
      g.save(); g.beginPath(); g.arc(mx0, my0, R, 0, Math.PI * 2); g.clip();
      g.fillStyle = "rgba(232,240,255,0.92)"; g.fillRect(mx0 - R, my0 - R, R * 2, R * 2);
      g.fillStyle = "#090d1a"; g.beginPath(); g.arc(mx0 + R * 0.45, my0 - R * 0.2, R * 0.92, 0, Math.PI * 2); g.fill();
      g.restore();
      for (const p of c.ps) {
        if (p.y < -40 || p.y > h + 40) { p.y = my0 + rand(-R, R); p.x = mx0 + rand(-R * 2, R); p.w = pick(DREAM); p.r = rand(-0.3, 0.3); }
        p.y += (16 + p.s * 18) * dt; p.x -= (10 + p.s * 14) * dt + Math.sin(t + p.h * 9) * 4 * dt;
        if (on) { const dx = p.x - mx, dy = p.y - my, d = Math.hypot(dx, dy); if (d < 110) p.x += (dx / d) * 60 * dt; }
        if (p.x < -120) p.y = h + 50;
        const fade = Math.max(0, Math.min(1, (h - p.y) / (h * 0.6))) * Math.min(1, Math.max(0, (p.y - my0) / 60));
        g.save(); g.translate(p.x, p.y); g.rotate(p.r! + Math.sin(t * 0.5 + p.h * 6) * 0.08);
        g.font = `${500} ${Math.round(14 + p.s * 14)}px ${c.font}`;
        g.fillStyle = `rgba(214,228,255,${fade * 0.55})`; g.fillText(p.w!, 0, 0); g.restore();
      }
      break;
    }
    case "fashion": {
      // scent notes: soft blooms rise, swell and evaporate, light ones first
      for (const p of c.ps) {
        const speed = 10 + p.h * 26;
        p.y -= speed * dt; p.x += Math.sin(t * 0.4 + p.h * 7) * 8 * dt;
        if (on) { const dx = p.x - mx, dy = p.y - my, d = Math.hypot(dx, dy); if (d < 140) { p.x += (dx / d) * 30 * dt; } }
        if (p.y < -60) { p.y = h + 60; p.x = rand(0, w); p.w = pick(NOTES); }
        const life = Math.max(0, Math.min(1, p.y / h));
        const r = 18 + (1 - life) * 46 * p.s;
        const col = p.h < 0.33 ? "214,160,140" : p.h < 0.66 ? "170,190,160" : "212,180,120";
        const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        gr.addColorStop(0, `rgba(${col},${0.32 * life})`); gr.addColorStop(1, `rgba(${col},0)`);
        g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, r, 0, Math.PI * 2); g.fill();
        g.font = `italic 13px ${c.font}`; g.fillStyle = `rgba(60,52,44,${0.45 * life})`; g.fillText(p.w!, p.x + r * 0.4, p.y);
      }
      break;
    }
  }
}

export default function Ambient({ kind }: { kind: AmbientKind }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const g = cv.getContext("2d");
    if (!g) return;
    const cs = getComputedStyle(document.body);
    const c: Ctx = { g, w: 0, h: 0, t: rand(0, 50), dt: 0, mx: -999, my: -999, on: false, ps: [], font: cs.getPropertyValue("--font-display") || "sans-serif", mono: cs.getPropertyValue("--font-mono") || "monospace" };
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const size = () => {
      const r = cv.getBoundingClientRect(), dpr = Math.min(1.5, window.devicePixelRatio || 1);
      const first = c.w === 0;
      c.w = r.width; c.h = r.height;
      cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (first) seed(kind, c);
    };
    size();
    let raf = 0, last = performance.now(), visible = true;
    const loop = (now: number) => {
      c.dt = Math.min(0.05, (now - last) / 1000); last = now; c.t += c.dt;
      frame(kind, c);
      raf = visible && !document.hidden ? requestAnimationFrame(loop) : 0;
    };
    const start = () => { if (!raf && !still) { last = performance.now(); raf = requestAnimationFrame(loop); } };
    if (still) { c.dt = 0; for (let i = 0; i < 90; i++) { c.dt = 1 / 30; c.t += c.dt; frame(kind, c); } }
    else start();
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); });
    io.observe(cv);
    const onVis = () => { if (!document.hidden) start(); };
    const onMove = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); c.mx = e.clientX - r.left; c.my = e.clientY - r.top; c.on = c.my >= 0 && c.my <= r.height; };
    const ro = new ResizeObserver(() => { size(); if (still) frame(kind, c); });
    ro.observe(cv);
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); document.removeEventListener("visibilitychange", onVis); window.removeEventListener("pointermove", onMove); };
  }, [kind]);
  return <canvas ref={ref} className="fx-ambient" data-kind={kind} aria-hidden />;
}
