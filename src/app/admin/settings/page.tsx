import AdminSidebar from "@/components/admin/AdminSidebar";
import { redirect } from "next/navigation";
import AdminMobileSidebar from "@/components/AdminMobileSidebar";
import DashboardIcon from "@/app/admin/dashboard/DashboardIcon";
import { countUnreadMessages } from "@/lib/messages";
import UserManagement from "@/components/UserManagement";
import { getCurrentUser } from "@/lib/session";
import "../dashboard/dashboard.css";
import "../dashboard/mobile.css";
import "../kost/management.css";
import "./settings.css";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  const initial = user.name.trim().charAt(0).toUpperCase() || "A";
  const unreadMessages = await countUnreadMessages();

  return <div className="wkd wkd-settings"><AdminMobileSidebar active="/admin/settings" unread={unreadMessages} /><AdminSidebar active="/admin/settings" unread={unreadMessages} /><div className="wkd-main"><header className="wkd-topbar"><div className="wkd-crumb"><DashboardIcon name="settings" size={16} /><span className="wkd-crumb-text">Dusun 7 Way Huwi</span><span className="wkd-crumb-sep">/</span><strong>Pengaturan</strong></div><div className="wkd-topbar-right"><div className="wkd-topbar-divider" /><div className="wkd-user"><div className="wkd-user-text"><p className="wkd-user-name">{user.name}</p><p className="wkd-user-role">Administrator WayKost</p></div><div className="wkd-avatar" aria-hidden="true">{initial}</div></div></div></header><main className="wkd-content settings-content"><section className="settings-welcome"><div><div className="kost-kicker"><span>PUSAT KONTROL WAYKOST</span></div><h1>Pengaturan &amp; Bantuan</h1><p>Kelola akun administrator dan pengaturan sistem WayKost.</p></div><span className="settings-admin-badge">Admin aktif</span></section><UserManagement currentUserId={user.id} /></main></div></div>;
}
