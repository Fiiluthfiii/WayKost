"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import DashboardIcon from "@/app/admin/dashboard/DashboardIcon";
import LogoutButton from "@/app/admin/dashboard/LogoutButton";
import { ADMIN_NAV } from "@/lib/admin-nav";



export default function AdminMobileSidebar({ active, unread = 0 }: { active?: string; unread?: number }) {
  const pathname = usePathname();
  // Halaman edit/impor kost (/admin/kost/...) menandai menu "Manajemen Kost".
  const path = active ?? pathname ?? "";
  const current = ADMIN_NAV.some((item) => item.href === path) ? path : path.startsWith("/admin/kost/") ? "/admin/kost" : path;
  const [open, setOpen] = useState(false);

  return (
    <div className={`wkd-mobile-sidebar${open ? " is-open" : ""}`}>
      <div className="wkd-mobile-bar">
        <div className="wkd-brand-mark"><DashboardIcon name="homeWork" size={19} /></div>
        <div className="wkd-mobile-brand">
          <b>Kost Way Huwi</b>
          <small>ADMIN DUSUN 7</small>
        </div>
        <button
          type="button"
          className="wkd-mobile-menu-button"
          aria-label={open ? "Tutup menu" : "Buka menu"}
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          <span /><span /><span />
        </button>
      </div>

      <div className="wkd-mobile-menu">
        <p>Navigasi Utama</p>
        <nav>
          {ADMIN_NAV.map(({ href, icon, label }) => (
            <Link key={href} href={href} className={current === href ? "active" : ""} aria-current={current === href ? "page" : undefined} onClick={() => setOpen(false)}>
              <DashboardIcon name={icon} size={17} />
              <span>{label}</span>
              {href === "/admin/pesan" && unread > 0 && <b className="wkd-nav-badge">{unread > 99 ? "99+" : unread}</b>}
            </Link>
          ))}
        </nav>
        <div className="wkd-mobile-live">
          <i />
          <div><b>SIG Dusun 7 Live</b><small>Desa Way Huwi, Lamsel</small></div>
        </div>
        <LogoutButton />
      </div>
    </div>
  );
}
