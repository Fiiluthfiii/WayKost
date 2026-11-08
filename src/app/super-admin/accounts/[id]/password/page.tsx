import { notFound, redirect } from "next/navigation";
import AdminShell from "@/components/AdminShell";
import ChangeUserPassword from "@/components/ChangeUserPassword";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function ChangePasswordPage({ params }: { params: { id: string } }) {
  const current = await getCurrentUser();
  if (!current) redirect("/admin/login");
  if (current.role !== "SUPER_ADMIN") redirect("/admin");
  const user = await prisma.user.findUnique({ where: { id: params.id }, select: { id: true, name: true, email: true } });
  if (!user) notFound();
  return <AdminShell active="accounts" superAdmin user={current}><main className="admin-main"><ChangeUserPassword user={user}/></main></AdminShell>;
}
