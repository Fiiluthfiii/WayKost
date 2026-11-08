import { redirect } from "next/navigation";
import AdminShell from "@/components/AdminShell";
import UserManagement from "@/components/UserManagement";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AccountsPage() {
  const current = await getCurrentUser();
  if (!current) redirect("/admin/login");
  if (current.role !== "SUPER_ADMIN") redirect("/admin");
  const [users, activeLayers] = await Promise.all([prisma.user.groupBy({ by: ["role"], _count: true }), prisma.dataset.count({ where: { isActive: true } })]);
  const total = users.reduce((sum, row) => sum + row._count, 0);
  const superCount = users.find((row) => row.role === "SUPER_ADMIN")?._count ?? 0;
  const adminCount = users.find((row) => row.role === "ADMIN")?._count ?? 0;
  return <AdminShell active="accounts" superAdmin user={current}><main className="admin-main"><div className="admin-topbar"><strong>Portal Kelola Data & Otoritas Sistem</strong></div><div className="admin-intro account-intro"><div className="eyebrow"><span>OTORITAS SISTEM PENUH</span> <b>/ SUPER ADMIN ACCESS</b></div><h1>Kelola Akun Administrator</h1><p>WebGIS PETANG — Modul kendali peran operator desa, akun administrator, dan otorisasi sistem.</p></div><div className="admin-stats"><div className="stat-card"><div><span className="stat-kicker">TOTAL AKUN TERDAFTAR</span><strong>{total}</strong> <b>Personil</b></div><span className="stat-icon cyan">●</span></div><div className="stat-card"><div><span className="stat-kicker">SUPER ADMIN</span><strong>{superCount}</strong> <b>Pimpinan / Kaur</b></div><span className="stat-icon blue">♙</span></div><div className="stat-card"><div><span className="stat-kicker">ADMIN BIASA</span><strong>{adminCount}</strong> <b>Operator Desa</b></div><span className="stat-icon teal">▣</span></div><div className="stat-card"><div><span className="stat-kicker">LAYER SPASIAL AKTIF</span><strong>{activeLayers}</strong> <b>Layer</b></div><span className="stat-icon green">◇</span></div></div><UserManagement currentUserId={current.id}/></main></AdminShell>;
}
