import Link from "next/link";
import DailyBars from "@/components/admin/DailyBars";
import { query, queryOne } from "@/lib/db";
import { getSettings, isoWeekId } from "@/lib/platform";
import { fmtUtc } from "@/lib/site";

function lastDays(n: number) {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) out.push(new Date(Date.now() - i * 86_400_000).toISOString().slice(0, 10));
  return out;
}

export default async function AdminDashboard() {
  const days = lastDays(14);
  const [runs, coins, totals, settings, audit] = await Promise.all([
    query<{ day: string; n: number }>(`SELECT CONVERT(char(10), started_at, 23) AS day, COUNT(*) AS n FROM dbo.game_runs WHERE status = 'SCORED' AND started_at >= DATEADD(DAY, -14, GETUTCDATE()) GROUP BY CONVERT(char(10), started_at, 23)`),
    query<{ day: string; n: number }>(`SELECT CONVERT(char(10), created_at, 23) AS day, SUM(amount_delta) AS n FROM dbo.economy_transactions WHERE amount_delta > 0 AND created_at >= DATEADD(DAY, -14, GETUTCDATE()) GROUP BY CONVERT(char(10), created_at, 23)`),
    queryOne<{ players: number; guests: number; live: number; scheduled: number; drafts: number; circulating: number; rejected: number; serials: number; inquiries: number }>(
      `SELECT (SELECT COUNT(*) FROM dbo.user_profiles WHERE is_guest = 0) AS players,
              (SELECT COUNT(*) FROM dbo.user_profiles WHERE is_guest = 1) AS guests,
              (SELECT COUNT(*) FROM dbo.posts WHERE status = 'PUBLISHED') AS live,
              (SELECT COUNT(*) FROM dbo.posts WHERE status = 'SCHEDULED') AS scheduled,
              (SELECT COUNT(*) FROM dbo.posts WHERE status = 'DRAFT') AS drafts,
              (SELECT ISNULL(SUM(coin_balance), 0) FROM dbo.wallets) AS circulating,
              (SELECT COUNT(*) FROM dbo.game_runs WHERE status = 'REJECTED' AND started_at >= DATEADD(DAY, -7, GETUTCDATE())) AS rejected,
              (SELECT COUNT(*) FROM dbo.reward_serials_pool WHERE is_redeemed = 0) AS serials,
              (SELECT COUNT(*) FROM dbo.contact_inquiries WHERE created_at >= DATEADD(DAY, -7, GETUTCDATE())) AS inquiries`),
    getSettings(),
    query<{ action: string; created_at: Date; username: string | null }>(`SELECT TOP 8 a.action, a.created_at, p.username FROM dbo.admin_audit_log a LEFT JOIN dbo.user_profiles p ON p.id = a.actor_id ORDER BY a.created_at DESC`),
  ]);
  const map = (rows: { day: string; n: number }[]) => days.map((d) => ({ day: d, value: Number(rows.find((r) => r.day === d)?.n ?? 0) }));
  const t = totals!;
  const frozen = settings.ECONOMY_FREEZE === "true", maint = settings.MAINTENANCE_MODE === "true";
  const tiles: [string, string, string?][] = [
    ["Registered players", t.players.toLocaleString("en-US"), `${t.guests.toLocaleString("en-US")} guests`],
    ["Coins in wallets", `◎ ${Number(t.circulating).toLocaleString("en-US")}`],
    ["Live posts", String(t.live), `${t.scheduled} scheduled · ${t.drafts} drafts`],
    ["Rejected runs (7d)", String(t.rejected), "failed server checks"],
    ["Voucher codes left", t.serials.toLocaleString("en-US")],
    ["Inquiries (7d)", String(t.inquiries)],
  ];
  return (
    <div className="admin-page">
      <header className="admin-head">
        <div><p className="kicker">Week {isoWeekId()}</p><h1 className="display display-m">Dashboard</h1></div>
        <div className="row" style={{ gap: 8 }}>
          <span className={`badge${frozen ? " badge-solid" : ""}`} style={{ color: frozen ? "#ff6b81" : undefined }}>Economy {frozen ? "frozen" : "open"}</span>
          <span className="badge" style={{ color: maint ? "#ff6b81" : undefined }}>Maintenance {maint ? "on" : "off"}</span>
        </div>
      </header>
      <div className="admin-tiles">{tiles.map(([k, v, s]) => <div key={k} className="cell card-pad"><p className="hud dim">{k}</p><p className="stat tabnum">{v}</p>{s && <p className="hud dim">{s}</p>}</div>)}</div>
      <div className="admin-charts">
        <div className="cell card-pad"><DailyBars data={map(runs)} label="Verified game runs per day (UTC)" unit="runs" /></div>
        <div className="cell card-pad"><DailyBars data={map(coins)} label="Coins issued per day (UTC)" unit="coins" /></div>
      </div>
      <section className="cell card-pad">
        <div className="row between"><p className="kicker">Recent admin activity</p><Link className="hud accent" href="/admin/settings">Kill switches →</Link></div>
        {audit.length === 0 ? <p className="dim">Nothing yet.</p> : (
          <table className="table"><tbody>{audit.map((a, i) => <tr key={i}><td className="hud">{a.action}</td><td>{a.username ?? "system"}</td><td className="hud dim">{fmtUtc(a.created_at)}</td></tr>)}</tbody></table>
        )}
      </section>
    </div>
  );
}
