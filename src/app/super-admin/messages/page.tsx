import { redirect } from "next/navigation";
import AdminOperations from "@/components/AdminOperations";
import AdminShell from "@/components/AdminShell";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function SuperAdminMessagesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (user.role !== "SUPER_ADMIN") redirect("/admin/messages");
  const messages = await prisma.message.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
  return <AdminShell active="messages" superAdmin user={user}><main className="admin-main activity-main"><div className="admin-topbar"><strong>Pusat Pesan & Pengawasan Sistem</strong></div><div className="admin-intro account-intro activity-intro"><div className="eyebrow"><span>◉ &nbsp; SUPER ADMIN CONTROL</span></div><h1>Pesan Masuk Terpusat</h1><p>Pantau seluruh komunikasi publik dan status tindak lanjut layanan WebGIS PETANG.</p></div><AdminOperations initialMessages={messages.map((m) => ({ ...m, createdAt: m.createdAt.toISOString() }))} superAdmin/></main></AdminShell>;
}
