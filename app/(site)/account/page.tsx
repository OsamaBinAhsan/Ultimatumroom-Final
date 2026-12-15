import type { Metadata } from "next";
import Link from "next/link";
import ThemeScope from "@/components/layout/ThemeScope";
import AuthForms from "@/components/account/AuthForms";
import LogoutButton from "@/components/account/LogoutButton";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { fmtUtc, n } from "@/lib/site";
import { getGameById } from "@/lib/games/registry";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your account", robots: { index: false } };

export default async function AccountPage({ searchParams }: PageProps<"/account">) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  const mode = sp.mode === "login" ? "login" : "signup";

  if (!user || user.isGuest) {
    return (
      <ThemeScope theme="core">
        <div className="wrap" style={{ padding: "64px var(--gutter)", display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,460px)", gap: 48 }}>
          <div>
            <p className="kicker">{user?.isGuest ? `Playing as ${user.username}` : "Account"}</p>
            <h1 className="display display-l" style={{ margin: "14px 0" }}>{user?.isGuest ? "Keep your coins." : "Join the room."}</h1>
            <p className="dim" style={{ fontSize: 18, maxWidth: 480 }}>
              {user?.isGuest
                ? `You have ${n(user.coins)} coins and ${n(user.xp)} XP as a guest. Create a free account to keep them, buy from the shop and vote in polls.`
                : "Free accounts keep your coins across devices, appear on weekly boards, and can spend coins in the shop."}
            </p>
          </div>
          <AuthForms initialMode={mode} isGuest={!!user?.isGuest} />
        </div>
      </ThemeScope>
    );
  }

  const [tx, inv, runs] = await Promise.all([
    query<{ transaction_type: string; amount_delta: number; balance_after: number; reference_id: string | null; created_at: Date }>(
      `SELECT TOP 15 transaction_type, amount_delta, balance_after, reference_id, created_at FROM dbo.economy_transactions WHERE player_id = @u ORDER BY id DESC`, { u: user.id }),
    query<{ name: string; slot_type: string | null; is_equipped: boolean }>(
      `SELECT s.name, i.slot_type, i.is_equipped FROM dbo.player_inventory i JOIN dbo.shop_items s ON s.id = i.item_id WHERE i.player_id = @u ORDER BY i.acquired_at DESC`, { u: user.id }),
    query<{ game_id: string; best: number; plays: number }>(
      `SELECT game_id, MAX(score) AS best, COUNT(*) AS plays FROM dbo.game_runs WHERE user_id = @u AND status = 'SCORED' GROUP BY game_id`, { u: user.id }),
  ]);
  const vouchers = await query<{ name: string; serial_code: string; redeemed_at: Date }>(
    `SELECT s.name, r.serial_code, r.redeemed_at FROM dbo.reward_serials_pool r JOIN dbo.shop_items s ON s.id = r.item_id WHERE r.redeemed_by_user_id = @u ORDER BY r.redeemed_at DESC`, { u: user.id });

  return (
    <ThemeScope theme="core">
      <div className="wrap" style={{ padding: "48px var(--gutter)" }}>
        <div className="row between">
          <div><p className="kicker">Signed in{user.role !== "USER" ? ` · ${user.role.replace("_", " ")}` : ""}</p><h1 className="display display-l" style={{ margin: "10px 0" }}>{user.username}</h1></div>
          <LogoutButton />
        </div>
        <div className="grid-lines" style={{ gridTemplateColumns: "repeat(3, 1fr)", margin: "24px 0 40px" }}>
          <div className="card-pad"><span className="hud">Coins</span><div className="display tabnum" style={{ fontSize: 48, color: "var(--gold)" }}>{n(user.coins)}</div></div>
          <div className="card-pad"><span className="hud">XP</span><div className="display tabnum" style={{ fontSize: 48 }}>{n(user.xp)}</div></div>
          <div className="card-pad"><span className="hud">Items owned</span><div className="display tabnum" style={{ fontSize: 48 }}>{inv.length}</div><Link href="/shop" className="hud accent">Manage loadout →</Link></div>
        </div>
        <div className="asym">
          <div className="card-pad">
            <h2 style={{ fontSize: 20 }}>Wallet ledger</h2>
            <div className="table-scroll"><table className="table"><thead><tr><th>When (UTC)</th><th>Type</th><th>Change</th><th>Balance</th></tr></thead>
              <tbody>{tx.length === 0 ? <tr><td colSpan={4} className="dim">No transactions yet. Play a game to earn coins.</td></tr> : tx.map((t, i) => (
                <tr key={i}><td className="mono">{fmtUtc(t.created_at)}</td><td>{t.transaction_type.replace(/_/g, " ").toLowerCase()}</td><td style={{ color: t.amount_delta > 0 ? "var(--good)" : "var(--bad)" }}>{t.amount_delta > 0 ? "+" : ""}{n(t.amount_delta)}</td><td>{n(t.balance_after)}</td></tr>))}
              </tbody></table></div>
          </div>
          <div className="card-pad">
            <h2 style={{ fontSize: 20 }}>Personal bests</h2>
            <table className="table"><tbody>{runs.length === 0 ? <tr><td className="dim">No verified runs yet.</td></tr> : runs.map((r) => (
              <tr key={r.game_id}><td>{getGameById(r.game_id)?.title}</td><td style={{ textAlign: "right" }}>{n(r.best)}</td><td className="hud" style={{ textAlign: "right" }}>{r.plays} plays</td></tr>))}</tbody></table>
            <h2 style={{ fontSize: 20, marginTop: 28 }}>Your voucher codes</h2>
            {vouchers.length === 0 ? <p className="dim">Sponsor vouchers you claim appear here.</p> : (
              <table className="table"><tbody>{vouchers.map((v) => <tr key={v.serial_code}><td>{v.name}</td><td className="mono" style={{ textTransform: "none" }}>{v.serial_code}</td></tr>)}</tbody></table>
            )}
          </div>
        </div>
      </div>
    </ThemeScope>
  );
}
