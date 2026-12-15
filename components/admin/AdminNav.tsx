"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/admin", label: "Dashboard", admin: false },
  { href: "/admin/content", label: "Content", admin: false },
  { href: "/admin/scheduler", label: "Scheduler", admin: false },
  { href: "/admin/shop", label: "Shop manager", admin: true },
  { href: "/admin/leaderboards", label: "Leaderboards & payouts", admin: true },
  { href: "/admin/users", label: "Users & wallets", admin: true },
  { href: "/admin/inquiries", label: "Inquiries", admin: true },
  { href: "/admin/settings", label: "Kill switches", admin: true },
];

export default function AdminNav({ role, username }: { role: string; username: string }) {
  const path = usePathname();
  return (
    <nav className="admin-nav" aria-label="Admin">
      <p className="kicker">Control room</p>
      <p className="hud dim">{username} · {role.replace("_", " ").toLowerCase()}</p>
      <ul>
        {LINKS.filter((l) => !l.admin || role === "SUPER_ADMIN").map((l) => {
          const on = l.href === "/admin" ? path === "/admin" : path.startsWith(l.href);
          return <li key={l.href}><Link href={l.href} aria-current={on ? "page" : undefined} className={on ? "on" : ""}>{l.label}</Link></li>;
        })}
      </ul>
    </nav>
  );
}
