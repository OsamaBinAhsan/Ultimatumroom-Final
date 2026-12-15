import "server-only";
import { notFound } from "next/navigation";
import { getCurrentUser } from "./auth";

/** Page-level guard for SUPER_ADMIN-only admin pages (editors get a 404). */
export async function requireSuperAdminPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "SUPER_ADMIN") notFound();
  return user;
}
