"use client";

import { useEffect, useMemo, useState } from "react";

type Log = {
  id: string;
  action: string;
  entity: string;
  entityId?: string | null;
  createdAt: string;
  details?: Record<string, unknown> | null;
  actor: { name: string; email: string; role: string } | null;
};

const PAGE_SIZE = 6;
const label = (value: string) => value.replaceAll("_", " ").toLowerCase().replace(/(^|\s)\S/g, (letter) => letter.toUpperCase());
const dateTime = (value: string) => new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "medium" }).format(new Date(value));
const day = (value: string) => new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(new Date(value));
const initials = (name: string) => name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();

function detailText(log: Log) {
  if (!log.details) return `Modul ${label(log.entity)} diproses oleh administrator.`;
  return Object.entries(log.details).map(([key, value]) => `${label(key)}: ${typeof value === "object" ? JSON.stringify(value) : String(value)}`).join(" · ");
}

export default function ActivityLogPanel() {
  const [logs, setLogs] = useState<Log[]>([]);
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("ALL");
  const [action, setAction] = useState("ALL");
  const [period, setPeriod] = useState("ALL");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    const response = await fetch("/api/admin/activity", { cache: "no-store" });
    if (!response.ok) { setError("Log aktivitas tidak dapat dimuat."); setLoading(false); return; }
    setLogs(await response.json()); setError(""); setLoading(false);
  }

  useEffect(() => { load(); }, []);
  useEffect(() => { setPage(1); }, [query, role, action, period]);

  const actions = useMemo(() => Array.from(new Set(logs.map((log) => log.action))), [logs]);
  const filtered = useMemo(() => {
    const now = new Date();
    return logs.filter((log) => {
      const haystack = `${log.action} ${log.entity} ${log.actor?.name ?? ""} ${log.actor?.email ?? ""} ${detailText(log)}`.toLowerCase();
      const matchesQuery = !query.trim() || haystack.includes(query.toLowerCase().trim());
      const matchesRole = role === "ALL" || log.actor?.role === role;
      const matchesAction = action === "ALL" || log.action === action;
      const created = new Date(log.createdAt);
      const matchesPeriod = period === "ALL" || (period === "TODAY" && created.toDateString() === now.toDateString()) || (period === "WEEK" && now.getTime() - created.getTime() <= 7 * 86400000);
      return matchesQuery && matchesRole && matchesAction && matchesPeriod;
    });
  }, [logs, query, role, action, period]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const today = logs.filter((log) => new Date(log.createdAt).toDateString() === new Date().toDateString()).length;
  const superCount = logs.filter((log) => log.actor?.role === "SUPER_ADMIN").length;
  const adminCount = logs.filter((log) => log.actor?.role === "ADMIN").length;

  function exportLogs() {
    const rows = [["Waktu", "Aktor", "Role", "Modul", "Tindakan", "Detail"], ...filtered.map((log) => [dateTime(log.createdAt), log.actor?.name ?? "Pengunjung", log.actor?.role ?? "-", log.entity, log.action, detailText(log)])];
    const csv = rows.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a"); link.href = url; link.download = `log-aktivitas-${new Date().toISOString().slice(0, 10)}.csv`; link.click(); URL.revokeObjectURL(url);
  }

  return <section className="activity-page-content">
    <div className="activity-stat-grid">
      <div className="activity-stat"><span>TOTAL LOG HARI INI</span><strong>{today}</strong><small>Aktivitas tercatat</small><b>↗ Aktivitas audit</b></div>
      <div className="activity-stat green-stat"><span>AKTIVITAS SUPER ADMIN</span><strong>{superCount}</strong><small>Tindakan</small><b>Manajemen akun & otorisasi</b></div>
      <div className="activity-stat blue-stat"><span>AKTIVITAS ADMIN BIASA</span><strong>{adminCount}</strong><small>Tindakan</small><b>Unggah, sounding & edit layer</b></div>
      <div className="activity-stat"><span>PERINGATAN & KEAMANAN</span><strong>0</strong><small>Insiden</small><b className="optimal">✓ Optimal &nbsp; Integritas data terjaga</b></div>
    </div>
    <div className="activity-toolbar">
      <input aria-label="Cari log aktivitas" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari berdasarkan nama admin, aksi, layer, atau berkas..." />
      <select aria-label="Filter peran" value={role} onChange={(event) => setRole(event.target.value)}><option value="ALL">Semua Peran (Super & Biasa)</option><option value="SUPER_ADMIN">Super Admin</option><option value="ADMIN">Admin Biasa</option></select>
      <select aria-label="Filter tindakan" value={action} onChange={(event) => setAction(event.target.value)}><option value="ALL">Semua Tindakan</option>{actions.map((item) => <option key={item} value={item}>{label(item)}</option>)}</select>
      <select aria-label="Filter waktu" value={period} onChange={(event) => setPeriod(event.target.value)}><option value="ALL">Semua Waktu</option><option value="TODAY">Hari Ini</option><option value="WEEK">7 Hari Terakhir</option></select>
      <button className="activity-refresh" onClick={load} title="Muat ulang log">↻</button>
      <button className="activity-export" onClick={exportLogs}>⇩ &nbsp; Ekspor Log</button>
    </div>
    <div className="activity-table-card">
      <div className="activity-table-heading"><div><span>☷</span><h2>Riwayat Lengkap Perubahan & Akses</h2></div><b>Menampilkan {visible.length} dari {filtered.length} Baris Log</b></div>
      {error ? <p className="activity-error">{error}</p> : <div className="activity-table-wrap"><table className="activity-table"><thead><tr><th>WAKTU & TANGGAL</th><th>AKTOR / ADMINISTRATOR</th><th>KATEGORI MODUL</th><th>TINDAKAN & DETAIL PERUBAHAN</th><th>STATUS & DAMPAK</th></tr></thead><tbody>{loading ? <tr><td colSpan={5} className="activity-empty">Memuat log aktivitas...</td></tr> : visible.length === 0 ? <tr><td colSpan={5} className="activity-empty">Belum ada aktivitas yang sesuai filter.</td></tr> : visible.map((log) => <tr key={log.id}><td><strong>{dateTime(log.createdAt)}</strong><small>{day(log.createdAt)}</small></td><td><div className="actor-cell"><i>{initials(log.actor?.name ?? "P")}</i><span><strong>{log.actor?.name ?? "Pengunjung"}</strong><small className={log.actor?.role === "SUPER_ADMIN" ? "super-role" : "admin-role"}>● {log.actor?.role === "SUPER_ADMIN" ? "Super Admin" : "Admin Biasa"}</small></span></div></td><td><em className={log.actor?.role === "SUPER_ADMIN" ? "module-super" : "module-default"}>{label(log.entity)}</em></td><td><strong>{label(log.action)}</strong><small>{detailText(log)}</small></td><td><b className="success-pill">Berhasil</b><small>{log.entity === "Dataset" ? "Publik berdampak" : "Sistem aman"}</small></td></tr>)}</tbody></table></div>}
      <div className="activity-footer"><span>Menampilkan {filtered.length ? (page - 1) * PAGE_SIZE + 1 : 0} - {Math.min(page * PAGE_SIZE, filtered.length)} dari {filtered.length} rekaman log audit</span><div><button disabled={page === 1} onClick={() => setPage((value) => value - 1)}>Sebelumnya</button>{Array.from({ length: totalPages }, (_, index) => index + 1).slice(Math.max(0, page - 2), page + 1).map((item) => <button className={item === page ? "current" : ""} key={item} onClick={() => setPage(item)}>{item}</button>)}<button disabled={page === totalPages} onClick={() => setPage((value) => value + 1)}>Selanjutnya</button></div></div>
    </div>
  </section>;
}
