import { redirect } from "next/navigation";
import AdminShell from "@/components/AdminShell";
import AdminOperations from "@/components/AdminOperations";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function ActivityPage() {
  const current = await getCurrentUser();
  if (!current) redirect("/admin/login");
  if (current.role !== "SUPER_ADMIN") redirect("/admin");
  return <AdminShell active="activity" superAdmin user={current}><main className="admin-main"><div className="admin-topbar"><strong>Audit & Monitoring Sistem WebGIS PETANG</strong></div><div className="admin-intro account-intro"><div className="eyebrow"><span>MONITORING SISTEM</span> <b>/ LOG AKTIVITAS</b></div><h1>Riwayat Aktivitas Sistem</h1><p>Catatan terverifikasi untuk setiap perubahan layer, akun, dan pesan yang diproses oleh operator.</p></div><AdminOperations mode="logs"/></main></AdminShell>;
}
