import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import AdminMobileSidebar from "@/components/AdminMobileSidebar";
import DashboardIcon, { type IconName } from "./DashboardIcon";
import LogoutButton from "./LogoutButton";
import "./dashboard.css";
import "./mobile.css";

export const dynamic = "force-dynamic";

type StatusFilter = "TERBIT" | "DRAFT" | null;

type DashboardSearchParams = {
  status?: string;
  q?: string;
};

const NAV_ITEMS: { href: string; label: string; icon: IconName; active?: boolean }[] = [
  { href: "/admin/dashboard", label: "Overview", icon: "dashboard", active: true },
  { href: "/admin/kost", label: "Manajemen Kost", icon: "apartment" },
  { href: "/admin/kost/baru", label: "Tambah Kost Baru", icon: "addCircle" },
  { href: "/peta", label: "Peta Spasial GIS", icon: "map" },
  { href: "/contact", label: "Pengaturan & Bantuan", icon: "settings" },
];

const STATUS_LABEL: Record<string, string> = {
  TERBIT: "Aktif Terverifikasi",
  DRAFT: "Menunggu Survey RT",
};

const TIPE_LABEL: Record<string, string> = {
  PUTRA: "Putra",
  PUTRI: "Putri",
  CAMPUR: "Campur",
};

const ACTION_LABEL: Record<string, string> = {
  MESSAGE_RECEIVED: "Pesan Warga Masuk",
  MESSAGE_STATUS_CHANGED: "Status Pesan Diperbarui",
  MESSAGE_DELETED: "Pesan Dihapus",
  DATASET_CREATED: "Layer GeoJSON Ditambahkan",
  DATASET_UPDATED: "Layer GeoJSON Diperbarui",
  DATASET_DELETED: "Layer GeoJSON Dihapus",
  DATASET_PHOTOS_UPDATED: "Foto Layer Diperbarui",
  WINDROSE_UPSERTED: "Data Windrose Diperbarui",
  USER_CREATED: "Akun Admin Dibuat",
  USER_UPDATED: "Akun Admin Diperbarui",
  USER_DELETED: "Akun Admin Dihapus",
};

function formatRupiah(value: number) {
  return `Rp ${value.toLocaleString("id-ID")}`;
}

function formatCompactRupiah(value: number) {
  if (value >= 1_000_000) {
    return `Rp ${(value / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })}jt`;
  }
  if (value >= 1_000) {
    return `Rp ${Math.round(value / 1_000).toLocaleString("id-ID")}rb`;
  }
  return formatRupiah(value);
}

function relativeTime(date: Date) {
  const minutes = Math.floor((Date.now() - date.getTime()) / 60_000);
  if (minutes < 1) return "Baru saja";
  if (minutes < 60) return `${minutes} menit lalu`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} jam lalu`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Kemarin";
  if (days < 7) return `${days} hari lalu`;
  return date
    .toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })
    .toUpperCase();
}

function humanizeAction(action: string) {
  const known = ACTION_LABEL[action];
  if (known) return known;
  return action
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function activityDetail(log: { entity: string; entityId: string | null; details: unknown }) {
  const details =
    log.details && typeof log.details === "object"
      ? (log.details as Record<string, unknown>)
      : null;

  if (details) {
    for (const key of ["name", "subject", "email", "month"]) {
      const value = details[key];
      if (typeof value === "string" && value.trim()) return value;
    }
  }

  return log.entityId ? `${log.entity} #${log.entityId.slice(-6)}` : log.entity;
}

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams?: DashboardSearchParams;
}) {
  const user = await requireUser();
  const isSuperAdmin = user.role === "SUPER_ADMIN";
  const initial = user.name.trim().charAt(0).toUpperCase() || "A";

  const rawStatus = (searchParams?.status ?? "").toUpperCase();
  const statusFilter: StatusFilter =
    rawStatus === "TERBIT" || rawStatus === "DRAFT" ? rawStatus : null;
  const query = (searchParams?.q ?? "").trim();

  const monthAgo = new Date();
  monthAgo.setDate(monthAgo.getDate() - 30);

  const tableWhere: Prisma.KostWhereInput = {
    deletedAt: null,
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(query
      ? {
          OR: [
            { nama: { contains: query, mode: "insensitive" } },
            { alamat: { contains: query, mode: "insensitive" } },
            { namaPemilik: { contains: query, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const activityWhere: Prisma.ActivityLogWhereInput = {
    action: { not: "DASHBOARD_VIEWED" },
  };

  const [
    totalKost,
    publishedKost,
    draftKost,
    newThisMonth,
    completeKost,
    geoCount,
    roomAggregate,
    tariffAggregate,
    recentActivities,
    activityCount,
    recentKost,
    filteredTotal,
    addressRows,
  ] = await Promise.all([
    prisma.kost.count({ where: { deletedAt: null } }),
    prisma.kost.count({ where: { deletedAt: null, status: "TERBIT" } }),
    prisma.kost.count({ where: { deletedAt: null, status: "DRAFT" } }),
    prisma.kost.count({ where: { deletedAt: null, createdAt: { gte: monthAgo } } }),
    prisma.kost.count({
      where: { deletedAt: null, namaPemilik: { not: null }, kontak: { not: null } },
    }),
    prisma.kost.count({
      where: { deletedAt: null, NOT: [{ latitude: 0 }, { longitude: 0 }] },
    }),
    prisma.kost.aggregate({
      where: { deletedAt: null },
      _sum: { jumlahKamar: true, kamarTersedia: true },
    }),
    prisma.kost.aggregate({
      where: { deletedAt: null },
      _avg: { hargaMin: true },
      _min: { hargaMin: true },
      _max: { hargaMin: true, hargaMax: true },
    }),
    prisma.activityLog.findMany({
      where: activityWhere,
      orderBy: { createdAt: "desc" },
      take: 4,
      include: { actor: { select: { name: true } } },
    }),
    prisma.activityLog.count({ where: activityWhere }),
    prisma.kost.findMany({
      where: tableWhere,
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        nama: true,
        slug: true,
        alamat: true,
        tipe: true,
        hargaMin: true,
        jumlahKamar: true,
        kamarTersedia: true,
        namaPemilik: true,
        kontak: true,
        status: true,
      },
    }),
    prisma.kost.count({ where: tableWhere }),
    prisma.kost.findMany({ where: { deletedAt: null }, select: { alamat: true } }),
  ]);

  const totalRooms = roomAggregate._sum.jumlahKamar ?? 0;
  const availableRooms = roomAggregate._sum.kamarTersedia ?? 0;
  const occupiedRooms = Math.max(totalRooms - availableRooms, 0);
  const occupancyPct = totalRooms > 0 ? (occupiedRooms / totalRooms) * 100 : 0;

  const geoPct = totalKost > 0 ? (geoCount / totalKost) * 100 : 0;
  const completePct = totalKost > 0 ? (completeKost / totalKost) * 100 : 0;

  const averageTariff = tariffAggregate._avg.hargaMin ?? 0;
  const minimumTariff = tariffAggregate._min.hargaMin ?? 0;
  const maximumTariff = tariffAggregate._max.hargaMax ?? tariffAggregate._max.hargaMin ?? 0;

  const rtCount = new Set(
    addressRows
      .map((row) => row.alamat.match(/\bRT\s*0?(\d{1,2})\b/i)?.[1])
      .filter((value): value is string => Boolean(value)),
  ).size;

  const occupancyLabel =
    occupancyPct >= 75 ? "Tinggi" : occupancyPct >= 40 ? "Sedang" : "Rendah";

  const roleLabel = isSuperAdmin ? "Super Admin" : "Operator Dusun 7";
  const roleBadge = isSuperAdmin ? "Super Admin" : "Admin RT/RW";
  const activityHref = isSuperAdmin ? "/super-admin/activity" : "/admin/activity";

  function tabHref(status: "TERBIT" | "DRAFT" | null) {
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    if (query) params.set("q", query);
    const qs = params.toString();
    return qs ? `/admin/dashboard?${qs}` : "/admin/dashboard";
  }

  return (
    <div className="wkd">
      <AdminMobileSidebar />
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
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`wkd-nav-link${item.active ? " is-active" : ""}`}
                  aria-current={item.active ? "page" : undefined}
                >
                  <DashboardIcon name={item.icon} size={18} />
                  <span>{item.label}</span>
                </Link>
              ))}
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

      <div className="wkd-main">
        <header className="wkd-topbar">
          <div className="wkd-crumb">
            <DashboardIcon name="apartment" size={16} />
            <span className="wkd-crumb-text">Dusun 7 Way Huwi</span>
            <span className="wkd-crumb-sep">/</span>
            <strong>Panel Operator</strong>
          </div>

          <div className="wkd-topbar-right">
            <form
              className="wkd-search"
              action="/admin/dashboard"
              method="get"
              role="search"
            >
              <DashboardIcon name="search" size={16} className="wkd-search-icon" />
              <input
                type="search"
                name="q"
                defaultValue={query}
                placeholder="Cari kost, nomor unit, atau pemilik..."
                aria-label="Cari kost, nomor unit, atau pemilik"
              />
              {statusFilter && (
                <input type="hidden" name="status" value={statusFilter} />
              )}
            </form>
            <div className="wkd-topbar-divider" aria-hidden="true" />
            <div className="wkd-user">
              <div className="wkd-user-text">
                <p className="wkd-user-name">{user.name}</p>
                <p className="wkd-user-role">{roleLabel}</p>
              </div>
              <div className="wkd-avatar" aria-hidden="true">
                {initial}
              </div>
            </div>
          </div>
        </header>

        <main className="wkd-content">
          <section className="wkd-welcome">
            <div className="wkd-welcome-copy">
              <div className="wkd-welcome-head">
                <h1>Selamat datang kembali, {user.name} 👋</h1>
                <span className="wkd-badge wkd-badge--role">{roleBadge}</span>
              </div>
              <p>
                Ringkasan validasi spasial dan status persebaran hunian Dusun 7 per hari
                ini.
              </p>
            </div>
            <Link href="/admin/kost/baru" className="wkd-btn-primary">
              <DashboardIcon name="addCircle" size={18} />
              <span>Tambah Kost Baru</span>
            </Link>
          </section>

          <section className="wkd-metrics" aria-label="Metrik Ringkasan Statistik">
            <article className="wkd-metric">
              <header className="wkd-metric-head">
                <h2 className="wkd-metric-title">Total Kost Terdata</h2>
                <span className="wkd-metric-icon">
                  <DashboardIcon name="apartment" size={20} />
                </span>
              </header>
              <div className="wkd-metric-body">
                <p className="wkd-metric-value">
                  <span>{totalKost}</span>
                  <small>Rumah Kost</small>
                </p>
                <div className="wkd-metric-meta">
                  <span className="wkd-badge">
                    <DashboardIcon name="trendingUp" size={13} />
                    <span>+{newThisMonth} bulan ini</span>
                  </span>
                  <span className="wkd-metric-note">
                    {rtCount > 0 ? `Tersebar di ${rtCount} RT` : "Tersebar di Dusun 7"}
                  </span>
                </div>
              </div>
            </article>

            <article className="wkd-metric">
              <header className="wkd-metric-head">
                <h2 className="wkd-metric-title">Kapasitas Kamar</h2>
                <span className="wkd-metric-icon">
                  <DashboardIcon name="bed" size={20} />
                </span>
              </header>
              <div className="wkd-metric-body">
                <p className="wkd-metric-value">
                  <span>{totalRooms}</span>
                  <small>Kamar</small>
                </p>
                <div className="wkd-metric-meta">
                  <span className="wkd-badge">
                    {occupiedRooms} Terisi ({Math.round(occupancyPct)}%)
                  </span>
                  <span className="wkd-metric-note is-free">
                    {availableRooms} Kosong
                  </span>
                </div>
              </div>
            </article>

            <article className="wkd-metric">
              <header className="wkd-metric-head">
                <h2 className="wkd-metric-title">Geospasial Presisi</h2>
                <span className="wkd-metric-icon">
                  <DashboardIcon name="compass" size={20} />
                </span>
              </header>
              <div className="wkd-metric-body">
                <p className="wkd-metric-value">
                  <span>{geoCount}</span>
                  <small>Titik Akurat</small>
                </p>
                <div className="wkd-metric-meta">
                  <span className="wkd-badge wkd-badge--success">
                    <span className="wkd-badge-dot" aria-hidden="true" />
                    <span>{Math.round(geoPct)}% Terkoordinat GPS</span>
                  </span>
                  <span className="wkd-metric-note">Datum WGS84</span>
                </div>
              </div>
            </article>
          </section>

          <div className="wkd-workspace">
            <div className="wkd-workspace-main">
              <section className="wkd-card">
                <div className="wkd-card-head">
                  <div className="wkd-card-heading">
                    <div className="wkd-card-title-row">
                      <h2 className="wkd-card-title">Data Registrasi Kost Terbaru</h2>
                      <span className="wkd-badge wkd-badge--muted">5 Teratas</span>
                    </div>
                    <p className="wkd-card-sub">
                      Daftar pembaruan unit dan perizinan operasional hunian warga
                    </p>
                  </div>

                  <div
                    className="wkd-tabs"
                    role="tablist"
                    aria-label="Filter status registrasi kost"
                  >
                    <Link
                      href={tabHref(null)}
                      className={`wkd-tab${statusFilter === null ? " is-active" : ""}`}
                      role="tab"
                      aria-selected={statusFilter === null}
                    >
                      Semua ({totalKost})
                    </Link>
                    <Link
                      href={tabHref("TERBIT")}
                      className={`wkd-tab${statusFilter === "TERBIT" ? " is-active" : ""}`}
                      role="tab"
                      aria-selected={statusFilter === "TERBIT"}
                    >
                      Aktif Terverifikasi ({publishedKost})
                    </Link>
                    <Link
                      href={tabHref("DRAFT")}
                      className={`wkd-tab${statusFilter === "DRAFT" ? " is-active" : ""}`}
                      role="tab"
                      aria-selected={statusFilter === "DRAFT"}
                    >
                      Review RT ({draftKost})
                    </Link>
                  </div>
                </div>

                <div className="wkd-table-wrap">
                  <table className="wkd-table">
                    <thead>
                      <tr>
                        <th scope="col">Nama Hunian &amp; Wilayah</th>
                        <th scope="col">Tipe</th>
                        <th scope="col">Pemilik / Kontak</th>
                        <th scope="col">Kamar</th>
                        <th scope="col">Tarif / Bulan</th>
                        <th scope="col">Status</th>
                        <th scope="col">Tindakan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentKost.length > 0 ? (
                        recentKost.map((kost) => {
                          const hasRoom = kost.jumlahKamar != null;
                          const occupied =
                            hasRoom && kost.kamarTersedia != null
                              ? Math.max((kost.jumlahKamar ?? 0) - kost.kamarTersedia, 0)
                              : null;

                          return (
                            <tr key={kost.id}>
                              <td>
                                <Link href={`/kost/${kost.slug}`} className="wkd-cell-name">
                                  {kost.nama}
                                </Link>
                                <p className="wkd-cell-loc">
                                  <DashboardIcon name="pin" size={13} />
                                  <span title={kost.alamat}>{kost.alamat}</span>
                                </p>
                              </td>
                              <td>
                                <span className="wkd-tipe">
                                  {TIPE_LABEL[kost.tipe] ?? kost.tipe}
                                </span>
                              </td>
                              <td>
                                <p className="wkd-owner-name">
                                  {kost.namaPemilik || "Belum diisi"}
                                </p>
                                <p className="wkd-owner-contact">
                                  {kost.kontak || "Kontak belum tersedia"}
                                </p>
                              </td>
                              <td>
                                {hasRoom ? (
                                  <span className="wkd-room">
                                    {kost.jumlahKamar}
                                    {occupied != null && (
                                      <small>
                                        {" "}
                                        ({occupied} Isi
                                        {occupied === kost.jumlahKamar ? " / Full" : ""})
                                      </small>
                                    )}
                                  </span>
                                ) : (
                                  <span className="wkd-room">
                                    <small>Belum dicatat</small>
                                  </span>
                                )}
                              </td>
                              <td>
                                <span className="wkd-price">
                                  {formatRupiah(kost.hargaMin)}
                                </span>
                              </td>
                              <td>
                                <span
                                  className={`wkd-status${
                                    kost.status === "DRAFT" ? " is-draft" : ""
                                  }`}
                                >
                                  <i aria-hidden="true" />
                                  {STATUS_LABEL[kost.status] ?? kost.status}
                                </span>
                              </td>
                              <td>
                                {kost.status === "TERBIT" && (
                                  <Link
                                    href={`/kost/${kost.slug}`}
                                    className="wkd-icon-btn"
                                    aria-label={`Lihat ${kost.nama}`}
                                    title={`Lihat ${kost.nama}`}
                                  >
                                    <DashboardIcon name="eye" size={18} />
                                  </Link>
                                )}
                                <Link
                                  href={`/admin/kost/${kost.id}/edit`}
                                  className="wkd-icon-btn"
                                  aria-label={`Ubah ${kost.nama}`}
                                  title={`Ubah ${kost.nama}`}
                                >
                                  <DashboardIcon name="edit" size={18} />
                                </Link>
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan={7}>
                            <p className="wkd-empty">
                              {query
                                ? `Tidak ada kost yang cocok dengan "${query}".`
                                : "Belum ada data kost pada filter ini."}
                            </p>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="wkd-table-foot">
                  <p>
                    Menampilkan {recentKost.length} dari {filteredTotal} unit terdaftar
                  </p>
                  <Link href="/admin/kost" className="wkd-text-link">
                    <span>Lihat Seluruh Direktori Kost</span>
                    <DashboardIcon name="arrowRight" size={16} />
                  </Link>
                </div>
              </section>

              <section className="wkd-bento" aria-label="Ringkasan Progres Operasional">
                <article className="wkd-bento-card">
                  <div className="wkd-bento-top">
                    <h3 className="wkd-bento-title">Tingkat Okupansi Dusun 7</h3>
                    <DashboardIcon name="pieChart" size={18} />
                  </div>
                  <div className="wkd-bento-row">
                    <p className="wkd-bento-value">{occupancyPct.toFixed(1)}%</p>
                    <span className="wkd-bento-tag">{occupancyLabel}</span>
                  </div>
                  <div className="wkd-progress" aria-hidden="true">
                    <span
                      style={{ width: `${Math.min(Math.max(occupancyPct, 0), 100)}%` }}
                    />
                  </div>
                  <p className="wkd-bento-note">
                    {occupiedRooms} dari {totalRooms} kamar berpenghuni
                  </p>
                </article>

                <article className="wkd-bento-card">
                  <div className="wkd-bento-top">
                    <h3 className="wkd-bento-title">Kelengkapan Data Pajak/Izin</h3>
                    <DashboardIcon name="verified" size={18} className="is-muted" />
                  </div>
                  <div className="wkd-bento-row">
                    <p className="wkd-bento-value">{completePct.toFixed(1)}%</p>
                    <span className="wkd-bento-tag is-muted">
                      {completeKost} Kost lengkap
                    </span>
                  </div>
                  <div className="wkd-progress" aria-hidden="true">
                    <span
                      className="is-navy"
                      style={{ width: `${Math.min(Math.max(completePct, 0), 100)}%` }}
                    />
                  </div>
                  <p className="wkd-bento-note">Verifikasi nama pemilik &amp; kontak</p>
                </article>

                <article className="wkd-bento-card">
                  <div className="wkd-bento-top">
                    <h3 className="wkd-bento-title">Rata-rata Tarif Kamar</h3>
                    <DashboardIcon name="payments" size={18} className="is-muted" />
                  </div>
                  <div className="wkd-bento-row">
                    <p className="wkd-bento-value">
                      {averageTariff > 0 ? formatCompactRupiah(averageTariff) : "—"}
                    </p>
                    <span className="wkd-bento-tag is-muted">/ bulan</span>
                  </div>
                  <div className="wkd-progress" aria-hidden="true">
                    <span
                      className="is-navy"
                      style={{ width: averageTariff > 0 ? "68%" : "0%" }}
                    />
                  </div>
                  <p className="wkd-bento-note">
                    {averageTariff > 0
                      ? `Rentang: ${formatCompactRupiah(
                          minimumTariff,
                        )} - ${formatCompactRupiah(maximumTariff)}`
                      : "Belum ada data tarif"}
                  </p>
                </article>
              </section>
            </div>

            <div className="wkd-workspace-side">
              <section className="wkd-gis" aria-label="Pratinjau Spasial GIS">
                <svg
                  className="wkd-gis-art"
                  viewBox="0 0 400 224"
                  preserveAspectRatio="xMidYMid slice"
                  aria-hidden="true"
                >
                  <defs>
                    <pattern
                      id="wkdGisGrid"
                      width="26"
                      height="26"
                      patternUnits="userSpaceOnUse"
                    >
                      <path
                        d="M26 0H0v26"
                        fill="none"
                        stroke="#ffffff"
                        strokeOpacity=".6"
                      />
                    </pattern>
                  </defs>
                  <rect width="400" height="224" fill="url(#wkdGisGrid)" />
                  <path
                    d="M-20 178C58 152 112 166 168 122c56-44 118-52 250-92"
                    fill="none"
                    stroke="#b7c9ea"
                    strokeWidth="16"
                    strokeLinecap="round"
                  />
                  <path
                    d="M-20 178C58 152 112 166 168 122c56-44 118-52 250-92"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2"
                    strokeDasharray="9 9"
                  />
                  <path
                    d="M84-20c6 58 34 84 26 128-8 44 20 70 22 136"
                    fill="none"
                    stroke="#c9d8f2"
                    strokeWidth="10"
                    strokeLinecap="round"
                  />
                  <g fill="#00322e">
                    <circle cx="98" cy="150" r="4" />
                    <circle cx="156" cy="132" r="4" />
                    <circle cx="214" cy="100" r="4" />
                    <circle cx="282" cy="76" r="4" />
                  </g>
                  <g fill="#ffffff" stroke="#00322e" strokeWidth="2">
                    <circle cx="98" cy="150" r="8" />
                    <circle cx="156" cy="132" r="8" />
                    <circle cx="214" cy="100" r="8" />
                    <circle cx="282" cy="76" r="8" />
                  </g>
                </svg>
                <div className="wkd-gis-overlay">
                  <div>
                    <p className="wkd-gis-title">Pratinjau Spasial GIS</p>
                    <p className="wkd-gis-sub">{geoCount} titik · WGS84</p>
                  </div>
                  <Link href="/peta" className="wkd-gis-link">
                    Buka Peta
                    <DashboardIcon name="arrowRight" size={14} />
                  </Link>
                </div>
              </section>

              <section className="wkd-card wkd-timeline-card">
                <header className="wkd-timeline-head">
                  <div>
                    <h2 className="wkd-card-title">Log Aktivitas Spasial</h2>
                    <p className="wkd-card-sub">Histori pembaruan status &amp; verifikasi</p>
                  </div>
                  <Link
                    href={activityHref}
                    className="wkd-icon-btn"
                    aria-label="Lihat log aktivitas"
                    title="Lihat log aktivitas"
                  >
                    <DashboardIcon name="refresh" size={18} />
                  </Link>
                </header>

                {recentActivities.length > 0 ? (
                  <ol className="wkd-timeline">
                    {recentActivities.map((log, index) => (
                      <li key={log.id}>
                        <span
                          className={`wkd-timeline-dot${
                            index === 1 ? " is-navy" : index > 1 ? " is-blue" : ""
                          }`}
                          aria-hidden="true"
                        />
                        <h3>{humanizeAction(log.action)}</h3>
                        <p>
                          <strong>{activityDetail(log)}</strong> ·{" "}
                          {log.actor?.name ?? "Sistem"}
                        </p>
                        <time dateTime={log.createdAt.toISOString()}>
                          {relativeTime(log.createdAt)}
                        </time>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="wkd-empty">Belum ada aktivitas tercatat.</p>
                )}

                <div className="wkd-timeline-foot">
                  <Link href={activityHref} className="wkd-btn-ghost">
                    Lihat Riwayat Lengkap ({activityCount} Log)
                  </Link>
                </div>
              </section>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
