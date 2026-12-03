"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import DashboardIcon from "@/app/admin/dashboard/DashboardIcon";
import LogoutButton from "@/app/admin/dashboard/LogoutButton";

const ITEMS = [
  ["/admin/dashboard", "dashboard", "Overview"],
  ["/admin/kost", "apartment", "Manajemen Kost"],
  ["/admin/kost/baru", "addCircle", "Tambah Kost Baru"],
  ["/peta", "map", "Peta Spasial GIS"],
  ["/admin/settings", "settings", "Pengaturan & Bantuan"],
] as const;

export default function AdminMobileSidebar({ active }: { active?: string }) {
  const pathname = usePathname();
  const current = active ?? pathname;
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
          {ITEMS.map(([href, icon, label]) => (
            <Link key={href} href={href} className={current === href ? "active" : ""} onClick={() => setOpen(false)}>
              <DashboardIcon name={icon} size={17} />
              <span>{label}</span>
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
