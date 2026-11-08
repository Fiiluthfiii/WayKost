import { redirect } from "next/navigation";
import AdminOperations from "@/components/AdminOperations";
import AdminShell from "@/components/AdminShell";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminMessagesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  const messages = await prisma.message.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
  return <AdminShell active="messages" superAdmin={user.role === "SUPER_ADMIN"} user={user}><main className="admin-main activity-main"><div className="admin-topbar"><strong>Pusat Pesan Masuk WebGIS PETANG</strong></div><div className="admin-intro account-intro activity-intro"><div className="eyebrow"><span>◉ &nbsp; LAYANAN KONTAK PUBLIK</span></div><h1>Pesan Masuk</h1><p>Terima dan tindak lanjuti pesan, usulan, serta pengaduan dari pengguna WebGIS.</p></div><AdminOperations initialMessages={messages.map((m) => ({ ...m, createdAt: m.createdAt.toISOString() }))} superAdmin={user.role === "SUPER_ADMIN"}/></main></AdminShell>;
}
