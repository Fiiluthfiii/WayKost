import Link from "next/link";
import AdminSidebar from "@/components/admin/AdminSidebar";
import type { Metadata } from "next";
import { requireUser } from "@/lib/session";
import { countUnreadMessages } from "@/lib/messages";
import DashboardIcon from "../../dashboard/DashboardIcon";
import ImportClient from "./ImportClient";
import "../../dashboard/dashboard.css";
import "../../dashboard/mobile.css";
import "../management.css";
import "./import.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Impor Data Kost · WayKost" };

export default async function ImportKostPage() {
  const user = await requireUser();
  const unreadMessages = await countUnreadMessages();
  return (
    <div className="wkd wkd-management">
      <AdminSidebar active="/admin/kost" unread={unreadMessages} />
      <div className="wkd-main">
        <header className="wkd-topbar">
          <div className="wkd-crumb"><DashboardIcon name="apartment" size={16} /><Link href="/admin/kost" className="wkd-crumb-text">Manajemen Kost</Link><span className="wkd-crumb-sep">/</span><strong>Impor data</strong></div>
          <div className="wkd-topbar-right"><div className="wkd-user"><div className="wkd-user-text"><p className="wkd-user-name">{user.name}</p><p className="wkd-user-role">Operator Dusun 7</p></div><div className="wkd-avatar">{user.name.slice(0, 1).toUpperCase()}</div></div></div>
        </header>
        <main className="wkd-content">
          <section className="kost-page-heading">
            <div>
              <div className="kost-kicker"><span>IMPOR MASSAL</span></div>
              <h1>Impor Data Kost dari CSV / Excel</h1>
              <p>Isi template di Excel atau Google Sheets, simpan sebagai CSV, lalu unggah di sini. Data dicek dulu sebelum disimpan, dan tidak ada yang tersimpan sampai Anda menekan tombol simpan.</p>
            </div>
            <div className="kost-heading-actions">
              <a href="/templates/template-impor-kost.csv" download className="kost-export">⇩ &nbsp; Unduh template</a>
              <Link href="/admin/kost" className="kost-export">← Kembali</Link>
            </div>
          </section>
          <ImportClient />
        </main>
      </div>
    </div>
  );
}
