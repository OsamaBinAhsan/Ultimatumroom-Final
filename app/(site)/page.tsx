import type { Metadata } from "next";
import Link from "next/link";
import ThemeScope from "@/components/layout/ThemeScope";
import Ambient, { type AmbientKind } from "@/components/fx/Ambient";
import GameCard from "@/components/arcade/GameCard";
import RoomCodeEntry from "@/components/arcade/RoomCodeEntry";
import Countdown from "@/components/arcade/Countdown";
import PostCard, { toCard } from "@/components/editorial/PostCard";
import { GAMES } from "@/lib/games/registry";
import { weekEndsAt } from "@/lib/platform";
import { latestAcross, type Post } from "@/lib/posts";
import { weeklyBoard, type BoardRow } from "@/lib/arcade";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: { absolute: "UltimatumRoom: Arcade, Reviews, Recipes, Style & News" },
  description: "Instant browser games with a weekly coin tournament, plus hands-on reviews, recipes, style and culture writing. One account, eight rooms.",
  alternates: { canonical: "/" },
};

type Room = { href: string; tile: string; kind: AmbientKind; kicker: string; title: string; line: string; cls?: string };

const ROOMS: Room[] = [
  { href: "/arcade", tile: "arcade", kind: "arcade", kicker: "Arcade", title: "Press start.", line: "Seven instant browser games. Four multiplayer rooms you join with a code, three solo ladders.", cls: "room-xl" },
  { href: "/leaderboards", tile: "core", kind: "core", kicker: "Leaderboards", title: "Top ten get paid.", line: "Boards close every Sunday at midnight UTC and the top ten in each game earn coins." },
  { href: "/shop", tile: "shop", kind: "shop", kicker: "Shop", title: "Spend what you win.", line: "Skins, game gear, sound packs and sponsor vouchers, bought with arcade coins." },
  { href: "/reviews", tile: "reviews", kind: "reviews", kicker: "Reviews", title: "We test it.", line: "How long we used it, what we measured, and who should skip it." },
  { href: "/recipes", tile: "recipes", kind: "recipes", kicker: "Recipes", title: "Cook it tonight.", line: "Jump straight to the recipe, scale it and tick off steps as you go." },
  { href: "/fashion", tile: "fashion", kind: "fashion", kicker: "Style Lab", title: "Smell like you meant it.", line: "Wardrobe advice and the chemistry behind every scent note." },
  { href: "/news", tile: "news", kind: "news", kicker: "News", title: "The wire.", line: "Short, sourced dispatches with timestamps in UTC.", cls: "room-wide" },
  { href: "/blogs", tile: "blogs", kind: "blogs", kicker: "Blogs", title: "Essays, slowly.", line: "Longer thinking on games, design and culture." },
];

const VERTICAL_OF: Record<string, string> = { "/reviews": "reviews", "/recipes": "recipes", "/fashion": "fashion", "/news": "news", "/blogs": "blogs" };

async function safe<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try { return await fn(); } catch (e) { console.error("home:", e); return fallback; }
}

export default async function Home() {
  const solo = GAMES.find((g) => g.tier === "SOLO") ?? GAMES[0];
  const [posts, board] = await Promise.all([
    safe<Post[]>(() => latestAcross(40), []),
    safe<BoardRow[]>(() => weeklyBoard(solo.id, 1), []),
  ]);
  const latestBy = (v: string) => posts.find((p) => p.vertical === v);
  const featured = [...GAMES.filter((g) => g.tier === "MULTIPLAYER").slice(0, 2), ...GAMES.filter((g) => g.tier === "SOLO").slice(0, 2)];
  const leader = board[0];

  return (
    <ThemeScope theme="core">
      <section className="wrap hero-pad arcade-hero">
        <div>
          <p className="kicker">One account · eight rooms</p>
          <h1 className="display display-xl">Play, then read.</h1>
          <p className="dim" style={{ maxWidth: 560, fontSize: 18 }}>An arcade with a weekly coin tournament, and a set of editorial desks next door: tested reviews, recipes, style, news and essays. Coins you win here spend in the shop.</p>
          <div className="row" style={{ marginTop: 28, gap: 12, flexWrap: "wrap" }}>
            <Link className="btn btn-solid" href="/arcade">Play a game</Link>
            <Link className="btn" href="#rooms">Explore the rooms</Link>
          </div>
        </div>
        <div className="arcade-hud">
          <RoomCodeEntry />
          <div className="rule" />
          <Countdown to={weekEndsAt().toISOString()} />
          <p className="hud dim">{leader ? `${solo.title} leader: ${leader.username} · ${leader.score.toLocaleString("en-US")}` : "No one has posted a score this week yet"}</p>
        </div>
      </section>

      <section id="rooms" className="wrap section" style={{ paddingTop: 24 }}>
        <div className="section-head"><h2 className="display display-m">Pick a room</h2><span className="hud">Each one has its own mood</span></div>
        <div className="rooms">
          {ROOMS.map((r) => {
            const v = VERTICAL_OF[r.href];
            const post = v ? latestBy(v) : undefined;
            return (
              <Link key={r.href} href={r.href} className={`room ${r.cls ?? ""}`} data-tile={r.tile}>
                <Ambient kind={r.kind} />
                <div className="room-body">
                  <span className="kicker">{r.kicker}</span>
                  <h3 className="display">{r.title}</h3>
                  <p className="dim">{r.line}</p>
                  {post && <p className="room-latest"><span className="hud">Latest</span> {post.title}</p>}
                  {r.href === "/arcade" && <p className="room-latest"><span className="hud">{GAMES.length} games</span> No sign-up needed to play</p>}
                  <span className="hud room-go">Enter →</span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="wrap section" data-tile="arcade" style={{ paddingTop: 0 }}>
        <div className="section-head"><h2 className="display display-m">From the arcade</h2><Link className="hud accent" href="/arcade">All {GAMES.length} games →</Link></div>
        <div className="game-grid">{featured.map((g) => <GameCard key={g.id} g={g} />)}</div>
      </section>

      {posts.length > 0 && (
        <section className="wrap section" style={{ paddingTop: 0 }}>
          <div className="section-head"><h2 className="display display-m">Latest from the desks</h2><span className="hud">Reviews · Recipes · Style · News · Essays</span></div>
          <div className="latest-grid">
            {posts.slice(0, 6).map((p) => <div key={p.id} className="cell" data-tile={p.vertical}><PostCard card={toCard(p)} /></div>)}
          </div>
        </section>
      )}
    </ThemeScope>
  );
}
