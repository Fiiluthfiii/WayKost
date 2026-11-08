import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function SuperAdminIndex() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  redirect(user.role === "SUPER_ADMIN" ? "/super-admin/accounts" : "/admin");
}
