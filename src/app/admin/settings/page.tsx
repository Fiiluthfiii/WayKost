import Link from "next/link";
import { redirect } from "next/navigation";
import AdminMobileSidebar from "@/components/AdminMobileSidebar";
import DashboardIcon, { type IconName } from "@/app/admin/dashboard/DashboardIcon";
import LogoutButton from "@/app/admin/dashboard/LogoutButton";
import UserManagement from "@/components/UserManagement";
import { getCurrentUser } from "@/lib/session";
import "../dashboard/dashboard.css";
import "../dashboard/mobile.css";
import "./settings.css";

export const dynamic = "force-dynamic";

const NAV_ITEMS: { href: string; label: string; icon: IconName; active?: boolean }[] = [
  { href: "/admin/dashboard", label: "Overview", icon: "dashboard" },
  { href: "/admin/kost", label: "Manajemen Kost", icon: "apartment" },
  { href: "/admin/kost/baru", label: "Tambah Kost Baru", icon: "addCircle" },
  { href: "/peta", label: "Peta Spasial GIS", icon: "map" },
  { href: "/admin/settings", label: "Pengaturan & Bantuan", icon: "settings", active: true },
];

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  const initial = user.name.trim().charAt(0).toUpperCase() || "A";

  return <div className="wkd wkd-settings"><AdminMobileSidebar active="/admin/settings" /><aside className="wkd-sidebar"><div><div className="wkd-brand"><div className="wkd-brand-mark"><DashboardIcon name="homeWork" size={20} /></div><div className="wkd-brand-text"><p className="wkd-brand-name">Kost Way Huwi</p><p className="wkd-brand-sub">Admin Dusun 7</p></div></div><div className="wkd-nav-wrap"><p className="wkd-nav-label">Navigasi Utama</p><nav aria-label="Navigasi Utama" className="wkd-nav">{NAV_ITEMS.map((item) => <Link key={item.href} href={item.href} className={`wkd-nav-link${item.active ? " is-active" : ""}`} aria-current={item.active ? "page" : undefined}><DashboardIcon name={item.icon} size={18} /><span>{item.label}</span></Link>)}</nav></div></div><div className="wkd-side-foot"><div className="wkd-live"><span className="wkd-live-dot" role="status" aria-label="SIG Dusun 7 Live" /><div><p className="wkd-live-name">SIG Dusun 7 Live</p><p className="wkd-live-sub">Desa Way Huwi, Lamsel</p></div></div><LogoutButton /></div></aside><div className="wkd-main"><header className="wkd-topbar"><div className="wkd-crumb"><DashboardIcon name="settings" size={16} /><span className="wkd-crumb-text">Dusun 7 Way Huwi</span><span className="wkd-crumb-sep">/</span><strong>Pengaturan</strong></div><div className="wkd-topbar-right"><div className="wkd-topbar-divider" /><div className="wkd-user"><div className="wkd-user-text"><p className="wkd-user-name">{user.name}</p><p className="wkd-user-role">Administrator WayKost</p></div><div className="wkd-avatar" aria-hidden="true">{initial}</div></div></div></header><main className="wkd-content settings-content"><section className="settings-welcome"><div><div className="kost-kicker"><span>PUSAT KONTROL WAYKOST</span></div><h1>Pengaturan &amp; Bantuan</h1><p>Kelola akun administrator dan pengaturan sistem WayKost.</p></div><span className="settings-admin-badge">Admin aktif</span></section><UserManagement currentUserId={user.id} /></main></div></div>;
}
