"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

export default function NavLinks({ items }: { items: { href: string; label: string }[] }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <>
      <nav className={`nav${open ? " open" : ""}`} aria-label="Main">
        {items.map((i) => (
          <Link key={i.href} href={i.href} onClick={() => setOpen(false)} aria-current={path === i.href || path.startsWith(i.href + "/") ? "page" : undefined}>
            {i.label}
          </Link>
        ))}
      </nav>
      <button className="btn btn-sm menu-toggle" aria-expanded={open} onClick={() => setOpen((o) => !o)} style={{ color: "#e9edf5" }}>
        {open ? "Close" : "Menu"}
      </button>
    </>
  );
}
