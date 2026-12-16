import Link from "next/link";
import RelicCard from "@/components/fx/RelicCard";
import GamePoster from "@/components/arcade/GamePoster";
import type { GameMeta } from "@/lib/games/registry";

/** The game card used on the arcade page and the home page, so both show games the same way. */
export default function GameCard({ g }: { g: GameMeta }) {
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
