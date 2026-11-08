import { redirect } from "next/navigation";
import AdminShell from "@/components/AdminShell";
import ActivityLogPanel from "@/components/ActivityLogPanel";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AdminActivityPage() {
  const current = await getCurrentUser();
  if (!current) redirect("/admin/login");
  if (current.role !== "ADMIN") redirect("/super-admin/activity");
  return <AdminShell active="activity" user={current}><main className="admin-main activity-main"><div className="admin-topbar"><strong>Audit Aktivitas Admin WebGIS PETANG</strong></div><div className="admin-intro account-intro activity-intro"><div className="eyebrow"><span>◉ &nbsp; Sistem Audit Geospasial</span></div><h1>Log Aktivitas & Audit Trail Sistem</h1><p>Rekaman jejak perubahan data spasial, pembaruan atribut batimetri, dan modifikasi layer yang dilakukan oleh Admin Biasa di wilayah pesisir Desa Batu Menyan, Kec. Teluk Pandan.</p></div><ActivityLogPanel /></main></AdminShell>;
}
