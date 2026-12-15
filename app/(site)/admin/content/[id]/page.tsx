import { notFound } from "next/navigation";
import PostEditor from "@/components/admin/PostEditor";
import { getPostForAdmin } from "@/lib/posts";
import { getCurrentUser } from "@/lib/auth";

export default async function EditPost({ params }: PageProps<"/admin/content/[id]">) {
  const post = await getPostForAdmin((await params).id);
  if (!post) notFound();
  const user = await getCurrentUser();
  return (
    <div className="admin-page">
      <header className="admin-head"><div><p className="kicker">{post.vertical} · {post.status.toLowerCase()}</p><h1 className="display display-m">Edit post</h1></div></header>
      <PostEditor canDelete={user?.role === "SUPER_ADMIN"} initial={{
        id: post.id, vertical: post.vertical, title: post.title, slug: post.slug, excerpt: post.excerpt, bluf: [...post.bluf, "", "", ""].slice(0, 3), body: post.body,
        cover: post.cover ?? "", status: post.status, scheduledFor: post.scheduledFor ? new Date(post.scheduledFor).toISOString().slice(0, 16) : "", tags: post.tags,
        meta: post.meta as unknown as Record<string, unknown>,
      }} />
    </div>
  );
}
