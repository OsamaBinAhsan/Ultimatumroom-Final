import type { Metadata } from "next";
import Link from "next/link";
import ThemeScope from "@/components/layout/ThemeScope";
import RelicCard from "@/components/fx/RelicCard";
import Countdown from "@/components/arcade/Countdown";
import { GAMES, getGame, getGameById } from "@/lib/games/registry";
import { weeklyBoard, weeklyRank } from "@/lib/arcade";
import { payoutHistory } from "@/lib/payouts";
import { isoWeekId, weekEndsAt, PAYOUT_TIERS } from "@/lib/platform";
import { getCurrentUser } from "@/lib/auth";
import { fmtUtc, n } from "@/lib/site";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Weekly Leaderboards & Coin Payouts",
  description: "Live Top-10 boards for every UltimatumRoom game. Boards close Sunday 23:59:59 UTC and the top ten in each game earn coins.",
};

const MEDAL = ["#eab308", "#cbd5e1", "#d97706"];

export default async function LeaderboardsPage({ searchParams }: PageProps<"/leaderboards">) {
  const sp = await searchParams;
  const game = getGame(typeof sp.game === "string" ? sp.game : "") ?? GAMES.find((g) => g.status === "LIVE") ?? GAMES[0];
  const week = isoWeekId();
  const [board, user, history] = await Promise.all([weeklyBoard(game.id, 10, week), getCurrentUser(), payoutHistory(60)]);
  const myRank = user ? await weeklyRank(game.id, user.id, week) : null;
  const podium = [board[1], board[0], board[2]];

  return (
    <ThemeScope theme="arcade">
      <section className="wrap hero-pad">
        <div className="between" style={{ alignItems: "end", gap: 32, flexWrap: "wrap" }}>
          <div>
            <p className="kicker">Week {week}</p>
            <h1 className="display display-xl">The board.</h1>
            <p className="dim" style={{ maxWidth: 560 }}>Your best score per game counts. Top ten in each game are paid in coins after the board closes. Scores are checked by our server, so what you see here is what was actually played.</p>
          </div>
          <Countdown to={weekEndsAt().toISOString()} />
        </div>
      </section>

      <nav className="wrap row" style={{ gap: 8, flexWrap: "wrap", paddingBottom: 24 }} aria-label="Choose a game">
        {GAMES.map((g) => (
          <Link key={g.id} href={`/leaderboards?game=${g.slug}`} className={`pill${g.id === game.id ? " on" : ""}`} aria-current={g.id === game.id ? "page" : undefined}>{g.title}</Link>
        ))}
      </nav>

      <section className="wrap section" aria-labelledby="podium-h">
        <h2 id="podium-h" className="sr-only">Top three in {game.title}</h2>
        {board.length === 0 ? (
          <div className="empty">
            <p className="display display-m">No scores yet this week.</p>
            <p className="dim">Be the first name on the {game.title} board.</p>
            <Link className="btn btn-solid" href={`/arcade/${game.slug}`}>Play {game.title}</Link>
          </div>
        ) : (
          <div className="podium">
            {podium.map((row, i) => {
              const place = [2, 1, 3][i];
              if (!row) return <div key={place} className="podium-slot podium-empty" />;
              return (
                <div key={row.userId} className={`podium-slot podium-${place}`}>
                  <RelicCard accent={MEDAL[place - 1]}>
                    <div className="card-pad podium-card">
                      <span className="hud" style={{ color: MEDAL[place - 1] }}>#{place}</span>
                      <p className="display display-m podium-name">{row.username}</p>
                      <p className="tabnum podium-score">{n(row.score)}</p>
                      <p className="hud dim">Pays ◎ {PAYOUT_TIERS[place]}</p>
                    </div>
                  </RelicCard>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {board.length > 0 && (
        <section className="wrap section">
          <div className="section-head between">
            <h2 className="display display-m">Top 10 · {game.title}</h2>
            <span className="hud dim">{myRank ? `You're #${myRank} this week` : user ? "You haven't scored this week" : ""}</span>
          </div>
          <div className="table-scroll">
            <table className="table">
              <thead><tr><th>Rank</th><th>Player</th><th className="num">Score</th><th className="num">Payout</th></tr></thead>
              <tbody>
                {board.map((r) => (
                  <tr key={r.userId} className={user?.id === r.userId ? "me" : undefined}>
                    <td className="tabnum">#{r.rank}</td>
                    <td>{r.username}</td>
                    <td className="num tabnum">{n(r.score)}</td>
                    <td className="num tabnum accent">◎ {PAYOUT_TIERS[r.rank] ?? 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="wrap section">
        <div className="section-head"><h2 className="display display-m">Payout tiers</h2></div>
        <div className="tile-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))" }}>
          {Object.entries(PAYOUT_TIERS).map(([k, v]) => [`#${k}`, v] as const).map(([k, v]) => (
            <div key={k} className="cell card-pad"><p className="hud dim">{k}</p><p className="tier-val tabnum">◎ {v}</p></div>
          ))}
        </div>
        <p className="dim" style={{ marginTop: 12, fontSize: 14 }}>Payouts run once the week has closed. Each player is paid once per game, for their best score. Every payout is logged below.</p>
      </section>

      <section className="wrap section">
        <div className="section-head"><h2 className="display display-m">Payout audit log</h2></div>
        {history.length === 0 ? <p className="dim">No payouts have been processed yet. The first one runs after this week closes.</p> : (
          <div className="table-scroll">
            <table className="table">
              <thead><tr><th>Week</th><th>Game</th><th>Rank</th><th>Player</th><th className="num">Score</th><th className="num">Coins</th><th>Processed</th></tr></thead>
              <tbody>
                {history.map((h) => (
                  <tr key={`${h.week_identifier}-${h.game_id}-${h.rank_position}`}>
                    <td className="tabnum">{h.week_identifier}</td><td>{getGameById(h.game_id)?.title ?? h.game_id}</td>
                    <td className="tabnum">#{h.rank_position}</td><td>{h.username}</td>
                    <td className="num tabnum">{n(h.score)}</td><td className="num tabnum">◎ {h.coins_awarded}</td>
                    <td className="hud dim">{fmtUtc(h.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </ThemeScope>
  );
}
