import type { Metadata } from "next";
import type { Post } from "./posts";
import { siteUrl } from "./site";

export function postMetadata(post: Post | null): Metadata {
  if (!post) return { title: "Not found" };
  const url = `${siteUrl()}/${post.vertical}/${post.slug}`;
  return {
    title: post.title,
    description: post.excerpt,
    alternates: { canonical: url },
    openGraph: { title: post.title, description: post.excerpt, url, type: "article", publishedTime: post.publishedAt?.toISOString?.(), images: post.cover ? [post.cover] : undefined },
  };
}
