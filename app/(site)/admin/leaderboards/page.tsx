import { PayoutButton } from "@/components/admin/AdminActions";
import { requireSuperAdminPage } from "@/lib/admin-guard";
import { GAMES } from "@/lib/games/registry";
import { weeklyBoard } from "@/lib/arcade";
import { payoutHistory } from "@/lib/payouts";
import { isoWeekId, previousWeekId, PAYOUT_TIERS } from "@/lib/platform";
import { queryOne } from "@/lib/db";
import { fmtUtc } from "@/lib/site";

export default async function AdminLeaderboards() {
  await requireSuperAdminPage();
  const prev = previousWeekId();
  const cur = isoWeekId();
  const [boards, paid, history] = await Promise.all([
    Promise.all(GAMES.map(async (g) => ({ g, cur: await weeklyBoard(g.id, 10, cur), prev: await weeklyBoard(g.id, 10, prev) }))),
    queryOne<{ n: number }>(`SELECT COUNT(DISTINCT game_id) AS n FROM dbo.leaderboard_payout_logs WHERE week_identifier = @prev`, { prev }),
    payoutHistory(40),
  ]);
  const withScores = boards.filter((b) => b.prev.length > 0).length;
  const owed = boards.reduce((s, b) => s + b.prev.reduce((t, r) => t + (PAYOUT_TIERS[r.rank] ?? 0), 0), 0);
  return (
    <div className="admin-page">
      <header className="admin-head"><div><p className="kicker">Weekly tournament</p><h1 className="display display-m">Leaderboards &amp; payouts</h1></div></header>
      <section className="cell card-pad" style={{ display: "grid", gap: 10 }}>
        <p className="kicker">Last week · {prev}</p>
        <p className="dim" style={{ margin: 0 }}>{withScores} of {GAMES.length} games have scores. Paying this week sends ◎ {owed.toLocaleString("en-US")} in total. The cron job does this automatically every Monday; this button is the manual fallback and is safe to press twice.</p>
        <PayoutButton week={prev} alreadyPaid={(paid?.n ?? 0) > 0 && (paid?.n ?? 0) >= withScores} />
      </section>
      <section>
        <p className="kicker">This week so far · {cur}</p>
        <div className="admin-boards">
          {boards.map(({ g, cur: rows }) => (
            <div key={g.id} className="cell card-pad">
              <p className="hud" style={{ color: g.accent }}>{g.title}</p>
              {rows.length === 0 ? <p className="dim">No scores.</p> : <ol className="gw-board">{rows.map((r) => <li key={r.userId}><span>#{r.rank}</span><span>{r.username}</span><span className="tabnum">{r.score.toLocaleString("en-US")}</span></li>)}</ol>}
            </div>
          ))}
        </div>
      </section>
      <section className="cell card-pad">
        <p className="kicker">Payout audit log</p>
        {history.length === 0 ? <p className="dim">No payouts yet.</p> : (
          <table className="table"><thead><tr><th>Week</th><th>Game</th><th>Rank</th><th>Player</th><th className="num">Coins</th><th>By</th><th>When</th></tr></thead>
            <tbody>{history.map((h, i) => <tr key={i}><td>{h.week_identifier}</td><td>{GAMES.find((g) => g.id === h.game_id)?.title}</td><td>#{h.rank_position}</td><td>{h.username}</td><td className="num tabnum">◎ {h.coins_awarded}</td><td className="hud">{h.processed_by}</td><td className="hud dim">{fmtUtc(h.created_at)}</td></tr>)}</tbody>
          </table>
        )}
      </section>
    </div>
  );
}
