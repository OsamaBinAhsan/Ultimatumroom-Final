import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ThemeScope from "@/components/layout/ThemeScope";
import GameWrapper, { type SlotChoice } from "@/components/arcade/GameWrapper";
import StructuredData from "@/components/seo/StructuredData";
import AdSlot from "@/components/trust/AdSlot";
import { GAMES, getGame } from "@/lib/games/registry";
import { GUIDES } from "@/lib/games/guides";
import { getCurrentUser } from "@/lib/auth";
import { getEquippedLoadout, weeklyBoard } from "@/lib/arcade";
import { query } from "@/lib/db";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/arcade/[slug]">): Promise<Metadata> {
  const game = getGame((await params).slug);
  if (!game) return {};
  return {
    title: `${game.title}: Play Free in Your Browser`,
    description: `${game.description} ${game.tagline}.`,
    alternates: { canonical: `/arcade/${game.slug}` },
    openGraph: { title: game.title, description: game.description, type: "website" },
  };
}

const SLOT_LABEL: Record<string, string> = { VISUAL_SKIN: "Visual skin", ACTION_JUICE: "Action juice", GAME_GEAR: "Game gear", AUDIO_THEME: "Audio theme" };

export default async function GamePage({ params }: PageProps<"/arcade/[slug]">) {
  const game = getGame((await params).slug);
  if (!game) notFound();
  const guide = GUIDES[game.slug];
  const user = await getCurrentUser();
  const [board, loadout] = await Promise.all([weeklyBoard(game.id, 10), getEquippedLoadout(user?.id ?? null, game.id)]);

  let slots: SlotChoice[] = game.supportedSlots.map((s) => ({ slot: s, label: SLOT_LABEL[s], equipped: null, owned: [] }));
  if (user) {
    const inv = await query<{ item_id: string; name: string; slot_type: string; is_equipped: boolean; game_id: string | null }>(
      `SELECT i.item_id, s.name, i.slot_type, i.is_equipped, s.game_id FROM dbo.player_inventory i JOIN dbo.shop_items s ON s.id = i.item_id
        WHERE i.player_id = @u AND i.slot_type IS NOT NULL`,
      { u: user.id },
    );
    slots = slots.map((s) => ({
      ...s,
      equipped: inv.find((i) => i.slot_type === s.slot && i.is_equipped)?.item_id ?? null,
      owned: inv.filter((i) => i.slot_type === s.slot && (s.slot !== "GAME_GEAR" || !i.game_id || i.game_id === game.id)).map((i) => ({ id: i.item_id, name: i.name })),
    }));
  }
  const others = GAMES.filter((g) => g.id !== game.id).slice(0, 3);

  return (
    <ThemeScope theme="arcade">
      <StructuredData type="VideoGame" data={{ title: game.title, description: game.description, url: `${siteUrl()}/arcade/${game.slug}`, playMode: game.tier === "MULTIPLAYER" ? "MultiPlayer" : "SinglePlayer", minPlayers: game.minPlayers, maxPlayers: game.maxPlayers, genre: game.genre }} />
      <div className="wrap" style={{ paddingTop: 28 }}>
        <nav className="hud dim" aria-label="Breadcrumb"><Link href="/arcade">Arcade</Link> / {game.title}</nav>
        <div className="between" style={{ alignItems: "end", gap: 16, flexWrap: "wrap", margin: "10px 0 18px" }}>
          <div>
            <h1 className="display display-l" style={{ margin: 0 }}>{game.title}</h1>
            <p className="dim" style={{ margin: "6px 0 0" }}>{game.tagline}</p>
          </div>
          <span className="badge" style={{ color: game.accent }}>{game.tier === "MULTIPLAYER" ? "Live room · server authoritative" : "Solo · server-verified score"}</span>
        </div>
        <Suspense fallback={<div className="gw-frame" style={{ aspectRatio: "16 / 9" }} />}>
          <GameWrapper
            game={{ id: game.id, slug: game.slug, title: game.title, tier: game.tier, aspectRatio: game.aspectRatio, minPlayers: game.minPlayers, maxPlayers: game.maxPlayers, accent: game.accent, controls: game.controls }}
            board={board.map((b) => ({ rank: b.rank, username: b.username, score: b.score }))}
            slots={slots} loggedIn={!!user && !user.isGuest} initialLoadout={loadout}
          />
        </Suspense>
      </div>

      <div className="wrap article-grid game-article">
        <article className="prose">
          {guide?.intro.map((p, i) => <p key={i}>{p}</p>)}
          <h2>Controls</h2>
          <div className="table-scroll">
            <table className="table">
              <thead><tr><th>Action</th><th>Keyboard &amp; mouse</th><th>Touch</th></tr></thead>
              <tbody>{game.controls.map((c) => <tr key={c.action}><td>{c.action}</td><td><kbd className="kbd">{c.keys}</kbd></td><td>{c.touch}</td></tr>)}</tbody>
            </table>
          </div>
          {guide?.sections.map((s) => (
            <section key={s.heading}>
              <h2>{s.heading}</h2>
              {s.body.map((p, i) => <p key={i}>{p}</p>)}
            </section>
          ))}
          <AdSlot slot="game-guide" />
          <h2>FAQ</h2>
          {guide?.faq.map((f) => (
            <details key={f.q} className="faq"><summary>{f.q}</summary><p>{f.a}</p></details>
          ))}
          <h2>Patch notes</h2>
          {guide?.patches.map((p) => (
            <div key={p.version} className="patch">
              <p className="hud"><b className="accent">v{p.version}</b> · {p.date}</p>
              <ul>{p.notes.map((n) => <li key={n}>{n}</li>)}</ul>
            </div>
          ))}
        </article>
        <aside className="game-aside">
          <div className="cell card-pad">
            <p className="kicker">Top 10 this week</p>
            {board.length === 0 ? <p className="dim">No scores yet. Be first.</p> : (
              <ol className="gw-board">{board.map((b) => <li key={b.rank}><span className="tabnum">#{b.rank}</span><span>{b.username}</span><span className="tabnum">{b.score.toLocaleString("en-US")}</span></li>)}</ol>
            )}
            <Link className="hud accent" href={`/leaderboards?game=${game.slug}`}>Full board →</Link>
          </div>
          <div className="cell card-pad">
            <p className="kicker">More games</p>
            <ul className="plain-list">{others.map((g) => <li key={g.id}><Link href={`/arcade/${g.slug}`}>{g.title}</Link><span className="hud dim"> · {g.tagline}</span></li>)}</ul>
          </div>
        </aside>
      </div>
    </ThemeScope>
  );
}
