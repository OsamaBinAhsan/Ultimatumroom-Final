import Link from "next/link";
import { postDate } from "@/lib/site";
import type { Post, NewsMeta } from "@/lib/posts";

export default function NewsTicker({ posts }: { posts: Post[] }) {
  if (!posts.length) return null;
  const items = [...posts, ...posts]; // duplicated for a seamless loop
  return (
    <div className="ticker" role="region" aria-label="Breaking news">
      <p className="label">{posts.some((p) => (p.meta as NewsMeta).breaking) ? "BREAKING" : "LATEST"}</p>
      <div className="track">
        {items.map((p, i) => (
          <Link key={`${p.id}-${i}`} href={`/news/${p.slug}`} tabIndex={i >= posts.length ? -1 : undefined}>
            {postDate(p.publishedAt).toISOString().slice(11, 16)} UTC · {p.title}
          </Link>
        ))}
      </div>
    </div>
  );
}
