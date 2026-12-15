import Link from "next/link";
import type { Post } from "@/lib/posts";
import { VERTICAL_LABEL } from "@/lib/site";
import { GAMES } from "@/lib/games/registry";

/** Hub-and-spoke links: up to the pillar hub, across to 2–3 siblings, and out to a playable game. */
export default function RelatedCluster({ post, siblings }: { post: Post; siblings: Post[] }) {
  const game = GAMES[(post.slug.length + post.title.length) % GAMES.length];
  return (
    <nav aria-label="Related" className="stack" style={{ ["--stack" as string]: "0px", borderTop: "1px solid var(--line)" }}>
      <Link href={`/${post.vertical}`} className="list-row" style={{ gridTemplateColumns: "120px 1fr" }}>
        <span className="hud">Hub</span><h3 style={{ margin: 0, fontSize: 17 }}>All {VERTICAL_LABEL[post.vertical]} guides →</h3>
      </Link>
      {siblings.map((s) => (
        <Link key={s.id} href={`/${s.vertical}/${s.slug}`} className="list-row" style={{ gridTemplateColumns: "120px 1fr" }}>
          <span className="hud">Read next</span><h3 style={{ margin: 0, fontSize: 17 }}>{s.title}</h3>
        </Link>
      ))}
      <Link href={`/arcade/${game.slug}`} className="list-row" style={{ gridTemplateColumns: "120px 1fr" }}>
        <span className="hud">Take a break</span><h3 style={{ margin: 0, fontSize: 17 }}>Play {game.title} →</h3>
      </Link>
    </nav>
  );
}
