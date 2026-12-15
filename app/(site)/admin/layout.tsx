import type { Metadata } from "next";
import { redirect } from "next/navigation";
import ThemeScope from "@/components/layout/ThemeScope";
import AdminNav from "@/components/admin/AdminNav";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

/** Role guard for every /admin page. API routes check roles again on their own. */
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const user = await getCurrentUser();
  if (!user || user.isGuest) redirect("/account?next=/admin");
  if (user.role !== "EDITOR" && user.role !== "SUPER_ADMIN") redirect("/account");
  return (
    <ThemeScope theme="admin">
      <div className="admin">
        <AdminNav role={user.role} username={user.username} />
        <div className="admin-main">{children}</div>
      </div>
    </ThemeScope>
  );
}
