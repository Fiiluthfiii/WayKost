"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";

type Page = "layers" | "messages" | "accounts" | "activity";
type CurrentUser = { name: string; email: string; role: "ADMIN" | "SUPER_ADMIN" };
function Icon({ name }: { name: string }) {
  const p = { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (name === "layers") return <svg {...p}><path d="m12 2 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 17l9 5 9-5"/></svg>;
  if (name === "users") return <svg {...p}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>;
  if (name === "activity") return <svg {...p}><path d="M3 12h4l3-9 4 18 3-9h4"/></svg>;
  if (name === "messages") return <svg {...p}><rect x="3" y="4" width="18" height="16" rx="2"/><path d="m3 7 9 6 9-6"/></svg>;
  if (name === "logout") return <svg {...p}><path d="m10 17 5-5-5-5m5 5H3M14 3h5v18h-5"/></svg>;
  return <svg {...p}><path d="M5 12h14M12 5l7 7-7 7"/></svg>;
}

export default function AdminShell({ children, active, superAdmin = false, user }: { children: ReactNode; active: Page; superAdmin?: boolean; user: CurrentUser }) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  async function logout() { await fetch("/api/auth/logout", { method: "POST" }); router.push("/admin/login"); router.refresh(); }
  const link = (page: Page, href: string, icon: string, label: string) => <a href={href} className={active === page ? "side-active" : "side-link"}><Icon name={icon}/><span>{label}</span></a>;
  return <div className="admin-shell"><aside className="admin-sidebar"><button type="button" className="admin-menu-toggle" aria-label={menuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}><span>☰</span></button><div className="admin-logo"><img className="admin-logo-image" src="/logo/logo_kkn.png" alt="Logo WebGIS PETANG"/><span>WebGIS <b>PETANG</b></span></div><p className="sidebar-label">ADMIN PANEL</p><nav className={`admin-nav ${menuOpen ? "open" : ""}`} onClick={() => setMenuOpen(false)}>{link("layers", "/admin", "layers", "Manajemen Layer")}{link("messages", superAdmin ? "/super-admin/messages" : "/admin/messages", "messages", "Pesan Masuk")}{superAdmin && link("accounts", "/super-admin/accounts", "users", "Kelola Akun Admin")}{link("activity", superAdmin ? "/super-admin/activity" : "/admin/activity", "activity", "Log Aktivitas")}</nav><div className="sidebar-bottom"><div className="sidebar-profile"><div className="sidebar-avatar">{user.name.slice(0, 1).toUpperCase()}</div><div><b>{user.name}</b><span>{user.email}</span><small>{user.role === "SUPER_ADMIN" ? "SUPER ADMIN" : "ADMIN"}</small></div></div><a href="/dashboard" className="side-link"><Icon name="layers"/><span>Dashboard Peta</span></a><button className="side-link side-logout" onClick={logout}><Icon name="logout"/><span>Keluar</span></button></div></aside>{children}</div>;
}
