"use client";
import Link from "next/link";
import { useRef } from "react";

/** News hero: kinetic newsprint collage. 3D perspective board tilts toward the cursor while clippings counter-parallax. */
export default function NewsprintCollage({ items }: { items: { title: string; href: string; kicker: string }[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const onMove = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--px", String((e.clientX - r.left) / r.width - 0.5));
    el.style.setProperty("--py", String((e.clientY - r.top) / r.height - 0.5));
  };
  return (
    <div ref={ref} className="collage" onPointerMove={onMove} onPointerLeave={() => { ref.current?.style.setProperty("--px", "0"); ref.current?.style.setProperty("--py", "0"); }}>
      <div className="collage-board">
        {items.slice(0, 5).map((it, i) => (
          <Link key={it.href} href={it.href} className={`clip clip-${i}`} style={{ ["--d" as string]: String((i % 3) + 1) }}>
            <span className="kicker">{it.kicker}</span>
            <span className="clip-title serif">{it.title}</span>
          </Link>
        ))}
        <div className="collage-mast serif" aria-hidden>THE WIRE</div>
      </div>
    </div>
  );
}
