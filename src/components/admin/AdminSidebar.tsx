import Link from "next/link";
import DashboardIcon from "@/app/admin/dashboard/DashboardIcon";
import LogoutButton from "@/app/admin/dashboard/LogoutButton";
import { ADMIN_NAV } from "@/lib/admin-nav";

/**
 * Sidebar desktop panel admin. Satu sumber menu untuk semua halaman admin,
 * supaya menu baru cukup ditambahkan di src/lib/admin-nav.ts.
 * Tidak memakai hook, jadi aman dipakai di server component maupun client component.
 */
export default function AdminSidebar({ active, unread = 0 }: { active: string; unread?: number }) {
  return (
    <aside className="wkd-sidebar">
      <div>
        <div className="wkd-brand">
          <div className="wkd-brand-mark">
            <DashboardIcon name="homeWork" size={20} />
          </div>
          <div className="wkd-brand-text">
            <p className="wkd-brand-name">Kost Way Huwi</p>
            <p className="wkd-brand-sub">Admin Dusun 7</p>
          </div>
        </div>

        <div className="wkd-nav-wrap">
          <p className="wkd-nav-label">Navigasi Utama</p>
          <nav aria-label="Navigasi Utama" className="wkd-nav">
            {ADMIN_NAV.map((item) => {
              const isActive = item.href === active;
              const badge = item.href === "/admin/pesan" && unread > 0 ? unread : 0;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`wkd-nav-link${isActive ? " is-active" : ""}`}
                  aria-current={isActive ? "page" : undefined}
                >
                  <DashboardIcon name={item.icon} size={18} />
                  <span>{item.label}</span>
                  {badge > 0 && (
                    <b className="wkd-nav-badge" aria-label={`${badge} pesan belum dibaca`}>
                      {badge > 99 ? "99+" : badge}
                    </b>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      <div className="wkd-side-foot">
        <div className="wkd-live">
          <span className="wkd-live-dot" role="status" aria-label="SIG Dusun 7 Live" />
          <div>
            <p className="wkd-live-name">SIG Dusun 7 Live</p>
            <p className="wkd-live-sub">Desa Way Huwi, Lamsel</p>
          </div>
        </div>
        <LogoutButton />
      </div>
    </aside>
  );
}
