import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { NAV } from "@/lib/site";
import NavLinks from "./NavLinks";
import WalletHud from "./WalletHud";

export default async function SiteHeader() {
  let user = null;
  try { user = await getCurrentUser(); } catch { /* DB down: render logged-out header */ }
  return (
    <header className="site-header">
      <div className="wrap bar">
        <Link href="/" className="brand" aria-label="UltimatumRoom home">
          <span className="brand-mark" aria-hidden>UR</span>
          <span>UltimatumRoom</span>
        </Link>
        <NavLinks items={NAV.map((i) => ({ ...i }))} />
        <WalletHud initial={user ? { username: user.username, coins: user.coins, xp: user.xp, isGuest: user.isGuest, role: user.role } : null} />
      </div>
    </header>
  );
}
