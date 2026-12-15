import type { Metadata } from "next";
import Link from "next/link";
import ThemeScope from "@/components/layout/ThemeScope";
import RelicCard from "@/components/fx/RelicCard";
import GamePoster from "@/components/arcade/GamePoster";
import RoomCodeEntry from "@/components/arcade/RoomCodeEntry";
import Countdown from "@/components/arcade/Countdown";
import { GAMES, type GameMeta } from "@/lib/games/registry";
import { weekEndsAt } from "@/lib/platform";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Arcade: Free Browser Games With a Weekly Coin Tournament",
  description: "Seven instant browser games. Four multiplayer rooms you join with a 4-character code, three solo score ladders, and a weekly Top-10 coin payout.",
  alternates: { canonical: "/arcade" },
};

function GameCard({ g }: { g: GameMeta }) {
  return (
    <RelicCard accent={g.accent}>
      <Link href={`/arcade/${g.slug}`} className="card-link game-card">
        <GamePoster slug={g.slug} accent={g.accent} />
        <div className="card-pad" style={{ display: "grid", gap: 8 }}>
          <div className="row between"><span className="badge" style={{ color: g.accent }}>{g.tier === "MULTIPLAYER" ? `${g.minPlayers === g.maxPlayers ? g.maxPlayers : `${g.minPlayers}–${g.maxPlayers}`} players` : "Solo ladder"}</span><span className="hud dim">{g.genre[0]}</span></div>
          <h3 style={{ margin: 0, fontSize: 22, letterSpacing: "-0.02em" }}>{g.title}</h3>
          <p className="dim" style={{ margin: 0, fontSize: 14 }}>{g.description}</p>
          <span className="hud accent">Play now →</span>
        </div>
      </Link>
    </RelicCard>
  );
}

export default async function ArcadePage() {
  const user = await getCurrentUser();
  const multi = GAMES.filter((g) => g.tier === "MULTIPLAYER");
  const solo = GAMES.filter((g) => g.tier === "SOLO");
  return (
    <ThemeScope theme="arcade">
      <section className="wrap hero-pad arcade-hero">
        <div>
          <p className="kicker">The arcade · {GAMES.length} games</p>
          <h1 className="display display-xl">Press start.</h1>
          <p className="dim" style={{ maxWidth: 560 }}>No downloads and no sign-up wall. Play as a guest straight away, earn coins, and climb this week&apos;s board. Create an account any time to keep your coins on every device.</p>
        </div>
        <div className="arcade-hud">
          <RoomCodeEntry />
          <div className="rule" />
          <Countdown to={weekEndsAt().toISOString()} />
          <p className="hud dim">{user ? `Signed in as ${user.username} · ◎ ${user.coins.toLocaleString("en-US")}` : "Playing as a guest until you sign up"}</p>
        </div>
      </section>

      <section className="wrap section">
        <div className="section-head"><h2 className="display display-m">Tier 1 · Multiplayer rooms</h2><span className="hud">Create a room, share the code</span></div>
        <div className="game-grid">{multi.map((g) => <GameCard key={g.id} g={g} />)}</div>
      </section>

      <section className="wrap section">
        <div className="section-head"><h2 className="display display-m">Tier 2 · Solo score ladders</h2><span className="hud">Server-verified scores</span></div>
        <div className="game-grid">{solo.map((g) => <GameCard key={g.id} g={g} />)}</div>
      </section>

      <section className="wrap section">
        <div className="grid-lines" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
          {[
            ["Fair scores", "Solo games send our server your inputs, not your score. The server replays the run from the same seed and works out the score itself."],
            ["Daily coin cap", "Each account can earn up to 600 coins a day from games, so the weekly board rewards skill, not hours of grinding."],
            ["Sunday payouts", "The top ten in every game are paid coins after the board closes at 23:59:59 UTC each Sunday. Every payout is logged in public."],
          ].map(([t, d]) => (
            <div key={t} className="card-pad"><p className="kicker">{t}</p><p className="dim" style={{ margin: 0 }}>{d}</p></div>
          ))}
        </div>
      </section>
    </ThemeScope>
  );
}
