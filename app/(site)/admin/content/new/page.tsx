import PostEditor from "@/components/admin/PostEditor";
import { getCurrentUser } from "@/lib/auth";

export default async function NewPost({ searchParams }: PageProps<"/admin/content/new">) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  const v = ["reviews", "fashion", "recipes", "news", "blogs"].includes(String(sp.v)) ? (sp.v as "reviews") : "blogs";
  return (
    <div className="admin-page">
      <header className="admin-head"><h1 className="display display-m">New post</h1></header>
      <PostEditor canDelete={user?.role === "SUPER_ADMIN"} initial={{ vertical: v, title: "", slug: "", excerpt: "", bluf: ["", "", ""], body: "", cover: "", status: "DRAFT", scheduledFor: "", tags: [], meta: {} }} />
    </div>
  );
}
