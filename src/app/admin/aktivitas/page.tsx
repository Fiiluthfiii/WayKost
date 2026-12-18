import Link from "next/link";
import type { Metadata } from "next";
import type { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";
import AdminSidebar from "@/components/admin/AdminSidebar";
import AdminTopbar from "@/components/admin/AdminTopbar";
import AdminMobileSidebar from "@/components/AdminMobileSidebar";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { countUnreadMessages } from "@/lib/messages";
import { ACTION_GROUPS, FIELD_LABEL, actionLabel, activitySubject, formatFieldValue, readDetails } from "@/lib/activity-format";
import "../dashboard/dashboard.css";
import "../dashboard/mobile.css";
import "../kost/management.css";
import "../admin-pages.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Log Aktivitas · WayKost", robots: { index: false } };

const PAGE_SIZE = 30;
const TZ = "Asia/Jakarta";
const PERIODS = [
  { value: "", label: "Semua waktu", days: 0 },
  { value: "1", label: "Hari ini", days: 1 },
  { value: "7", label: "7 hari terakhir", days: 7 },
  { value: "30", label: "30 hari terakhir", days: 30 },
] as const;

type SearchParams = { admin?: string; jenis?: string; periode?: string; login?: string; page?: string };

const dayKey = (date: Date) => date.toLocaleDateString("en-CA", { timeZone: TZ });
const dayLabel = (date: Date) => date.toLocaleDateString("id-ID", { timeZone: TZ, weekday: "long", day: "numeric", month: "long", year: "numeric" });
const timeLabel = (date: Date) => date.toLocaleTimeString("id-ID", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });

/** Awal hari ini menurut WIB, dikurangi (days - 1) hari. */
function periodStart(days: number) {
  const todayWib = dayKey(new Date());
  const start = new Date(`${todayWib}T00:00:00+07:00`);
  start.setUTCDate(start.getUTCDate() - (days - 1));
  return start;
}

export default async function ActivityLogPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");

  const admins = await prisma.user.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, email: true } });
  const adminParam = searchParams.admin ?? "";
  const admin = adminParam === "sistem" || admins.some((item) => item.id === adminParam) ? adminParam : "";
  const group = ACTION_GROUPS.find((item) => item.value === searchParams.jenis);
  const period = PERIODS.find((item) => item.value === (searchParams.periode ?? "")) ?? PERIODS[0];
  const showLogin = searchParams.login === "1";
  const page = Math.max(1, Number.parseInt(searchParams.page ?? "1", 10) || 1);

  const where: Prisma.ActivityLogWhereInput = {
    ...(admin === "sistem" ? { actorId: null } : admin ? { actorId: admin } : {}),
    ...(group ? { action: { in: group.actions.filter((action) => showLogin || action !== "USER_LOGIN") } } : showLogin ? {} : { action: { notIn: ["USER_LOGIN", "DASHBOARD_VIEWED"] } }),
    ...(period.days ? { createdAt: { gte: periodStart(period.days) } } : {}),
  };

  const weekStart = periodStart(7);
  const [logs, total, todayCount, weekCount, weekActors, unreadMessages] = await Promise.all([
    prisma.activityLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE, include: { actor: { select: { name: true, email: true } } } }),
    prisma.activityLog.count({ where }),
    prisma.activityLog.count({ where: { createdAt: { gte: periodStart(1) }, action: { notIn: ["USER_LOGIN", "DASHBOARD_VIEWED"] } } }),
    prisma.activityLog.count({ where: { createdAt: { gte: weekStart }, action: { notIn: ["USER_LOGIN", "DASHBOARD_VIEWED"] } } }),
    prisma.activityLog.findMany({ where: { createdAt: { gte: weekStart }, actorId: { not: null }, action: { notIn: ["USER_LOGIN", "DASHBOARD_VIEWED", "MESSAGE_RECEIVED"] } }, distinct: ["actorId"], select: { actorId: true } }),
    countUnreadMessages(),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // Tautan ke kost hanya untuk kost yang masih ada (belum dihapus).
  const kostIds = [...new Set(logs.filter((log) => log.entity === "Kost" && log.entityId).map((log) => log.entityId as string))];
  const liveKost = new Set(
    kostIds.length ? (await prisma.kost.findMany({ where: { id: { in: kostIds }, deletedAt: null }, select: { id: true } })).map((kost) => kost.id) : [],
  );

  const makeHref = (changes: Partial<SearchParams>) => {
    const params = new URLSearchParams();
    const current: SearchParams = { admin, jenis: group?.value, periode: period.value, login: showLogin ? "1" : undefined, ...changes };
    for (const [key, value] of Object.entries(current)) if (value) params.set(key, value);
    if (!("page" in changes)) params.delete("page");
    const query = params.toString();
    return query ? `/admin/aktivitas?${query}` : "/admin/aktivitas";
  };

  // Kelompokkan per hari (WIB) supaya mudah dibaca.
  const days: { key: string; label: string; items: typeof logs }[] = [];
  for (const log of logs) {
    const key = dayKey(log.createdAt);
    const last = days[days.length - 1];
    if (last?.key === key) last.items.push(log);
    else days.push({ key, label: dayLabel(log.createdAt), items: [log] });
  }

  return (
    <div className="wkd wkd-management">
      <AdminMobileSidebar active="/admin/aktivitas" unread={unreadMessages} />
      <AdminSidebar active="/admin/aktivitas" unread={unreadMessages} />
      <div className="wkd-main">
        <AdminTopbar icon="activity" title="Log Aktivitas" userName={user.name} />
        <main className="wkd-content">
          <section className="kost-page-heading">
            <div>
              <div className="kost-kicker"><span>RIWAYAT PERUBAHAN</span></div>
              <h1>Log Aktivitas Admin</h1>
              <p>Semua perubahan yang dilakukan admin tercatat di sini: siapa, kapan, dan kolom apa yang diubah. Catatan tidak bisa diedit atau dihapus dari panel.</p>
            </div>
          </section>

          <section className="adm-stats" aria-label="Ringkasan aktivitas">
            <article><span>Perubahan hari ini</span><strong>{todayCount}</strong></article>
            <article><span>Perubahan 7 hari terakhir</span><strong>{weekCount}</strong></article>
            <article><span>Admin aktif 7 hari terakhir</span><strong>{weekActors.length}</strong><small>dari {admins.length} akun admin</small></article>
          </section>

          <section className="adm-card adm-filter" aria-label="Saring log">
            <form action="/admin/aktivitas" method="get">
              <label><span>Admin</span>
                <select name="admin" defaultValue={admin}>
                  <option value="">Semua admin</option>
                  {admins.map((item) => <option key={item.id} value={item.id}>{item.name} ({item.email})</option>)}
                  <option value="sistem">Sistem / warga</option>
                </select>
              </label>
              <label><span>Jenis aktivitas</span>
                <select name="jenis" defaultValue={group?.value ?? ""}>
                  <option value="">Semua jenis</option>
                  {ACTION_GROUPS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                </select>
              </label>
              <label><span>Periode</span>
                <select name="periode" defaultValue={period.value}>
                  {PERIODS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                </select>
              </label>
              <label className="adm-check"><input type="checkbox" name="login" value="1" defaultChecked={showLogin} /> <span>Tampilkan riwayat login</span></label>
              <div className="adm-filter-actions">
                <button type="submit" className="adm-btn adm-btn-primary">Terapkan</button>
                {(admin || group || period.value || showLogin) && <Link href="/admin/aktivitas" className="adm-btn">Reset</Link>}
              </div>
            </form>
            <p className="adm-filter-summary">{total.toLocaleString("id-ID")} catatan ditemukan</p>
          </section>

          {logs.length === 0 ? (
            <section className="adm-card adm-empty">
              <b>Belum ada aktivitas yang cocok.</b>
              <p>Aktivitas baru tercatat setiap kali admin menambah, mengubah, menerbitkan, atau menghapus data.</p>
            </section>
          ) : (
            days.map((day) => (
              <section key={day.key} className="adm-card adm-log-day">
                <h2>{day.label}</h2>
                <ol className="adm-log">
                  {day.items.map((log) => {
                    const meta = actionLabel(log.action);
                    const details = readDetails(log.details);
                    const subject = activitySubject(log.action, details);
                    const changes = Array.isArray(details.changes) ? details.changes : [];
                    const kostLink = log.entity === "Kost" && log.entityId && liveKost.has(log.entityId) ? `/admin/kost/${log.entityId}/edit` : null;
                    const messageLink = log.entity === "Message" && log.entityId && log.action !== "MESSAGE_DELETED" ? `/admin/pesan?id=${log.entityId}` : null;
                    const link = kostLink ?? messageLink;
                    return (
                      <li key={log.id} className={`adm-log-item tone-${meta.tone}`}>
                        <time dateTime={log.createdAt.toISOString()}>{timeLabel(log.createdAt)}</time>
                        <div className="adm-log-body">
                          <p className="adm-log-line">
                            <b>{log.actor?.name ?? details.actorName ?? (log.action === "MESSAGE_RECEIVED" ? "Warga" : "Sistem")}</b>
                            <span className={`adm-pill tone-${meta.tone}`}>{meta.label}</span>
                            {subject && (link ? <Link href={link}>{subject}</Link> : <em>{subject}</em>)}
                          </p>
                          {changes.length > 0 && (
                            <ul className="adm-changes">
                              {changes.map((change, index) => (
                                <li key={`${change.field}-${index}`}>
                                  <span>{FIELD_LABEL[change.field] ?? change.field}</span>
                                  <del>{formatFieldValue(change.field, change.from)}</del>
                                  <i aria-hidden="true">→</i>
                                  <ins>{formatFieldValue(change.field, change.to)}</ins>
                                </li>
                              ))}
                            </ul>
                          )}
                          {(log.actor?.email ?? details.actorEmail) && <small>{log.actor?.email ?? details.actorEmail}{!log.actor && details.actorName ? " · akun sudah dihapus" : ""}</small>}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </section>
            ))
          )}

          {totalPages > 1 && (
            <nav className="adm-pagination" aria-label="Halaman log">
              {page > 1 ? <Link href={makeHref({ page: String(page - 1) })}>← Sebelumnya</Link> : <span />}
              <b>Halaman {page} dari {totalPages}</b>
              {page < totalPages ? <Link href={makeHref({ page: String(page + 1) })}>Berikutnya →</Link> : <span />}
            </nav>
          )}
        </main>
      </div>
    </div>
  );
}
