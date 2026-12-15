"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export interface HudUser { username: string; coins: number; xp: number; isGuest: boolean; role: string }

/** Live wallet telemetry in the global header. Any page can dispatch `ur:wallet` to refresh it. */
export function refreshWallet(detail?: Partial<HudUser>) {
  window.dispatchEvent(new CustomEvent("ur:wallet", { detail }));
}

export default function WalletHud({ initial }: { initial: HudUser | null }) {
  const [user, setUser] = useState(initial);
  const [bump, setBump] = useState(false);
  const prev = useRef(initial?.coins ?? 0);

  useEffect(() => {
    async function onWallet(e: Event) {
      const detail = (e as CustomEvent).detail as Partial<HudUser> | undefined;
      if (detail && typeof detail.coins === "number" && user) {
        setUser({ ...user, ...detail });
        return;
      }
      try {
        const res = await fetch("/api/me", { cache: "no-store" });
        const data = await res.json();
        setUser(data.user);
      } catch { /* ignore */ }
    }
    window.addEventListener("ur:wallet", onWallet);
    return () => window.removeEventListener("ur:wallet", onWallet);
  }, [user]);

  useEffect(() => {
    if (user && user.coins !== prev.current) {
      prev.current = user.coins;
      setBump(true);
      const t = setTimeout(() => setBump(false), 650);
      return () => clearTimeout(t);
    }
  }, [user]);

  if (!user) {
    return (
      <div className="hud-cluster">
        <Link href="/account?mode=login" className="hud-signin">Sign in</Link>
        <Link href="/arcade" className="hud-cta">Play a game</Link>
      </div>
    );
  }
  return (
    <div className="hud-cluster" aria-label="Wallet">
      <Link href="/shop" className={`hud-coins tabnum${bump ? " bump" : ""}`} title="Coin balance">
        <span aria-hidden>◎</span> {user.coins.toLocaleString("en-US")}
      </Link>
      <span className="hud-xp tabnum" title="Experience points">{user.xp.toLocaleString("en-US")} XP</span>
      <Link href="/account" title={user.isGuest ? "Guest: save your progress" : "Account"}>
        {user.isGuest ? "Save progress" : user.username}
      </Link>
      {(user.role === "SUPER_ADMIN" || user.role === "EDITOR") && <Link href="/admin" className="hud-admin">Admin</Link>}
    </div>
  );
}
