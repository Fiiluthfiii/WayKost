import Link from "next/link";
import type { Metadata } from "next";
import type { MessageStatus, Prisma } from "@prisma/client";
import { redirect } from "next/navigation";
import AdminSidebar from "@/components/admin/AdminSidebar";
import AdminTopbar from "@/components/admin/AdminTopbar";
import AdminMobileSidebar from "@/components/AdminMobileSidebar";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import MessageActions from "./MessageActions";
import "../dashboard/dashboard.css";
import "../dashboard/mobile.css";
import "../kost/management.css";
import "../admin-pages.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Pesan Masuk · WayKost", robots: { index: false } };

const PAGE_SIZE = 20;
const TZ = "Asia/Jakarta";

const TABS: { value: string; label: string; where: Prisma.MessageWhereInput }[] = [
  { value: "", label: "Kotak masuk", where: { status: { not: "ARCHIVED" } } },
  { value: "UNREAD", label: "Belum dibaca", where: { status: "UNREAD" } },
  { value: "READ", label: "Sudah dibaca", where: { status: "READ" } },
  { value: "REPLIED", label: "Sudah dibalas", where: { status: "REPLIED" } },
  { value: "ARCHIVED", label: "Arsip", where: { status: "ARCHIVED" } },
];

const STATUS_LABEL: Record<MessageStatus, string> = { UNREAD: "Belum dibaca", READ: "Sudah dibaca", REPLIED: "Sudah dibalas", ARCHIVED: "Arsip" };

type SearchParams = { status?: string; q?: string; id?: string; page?: string };

function shortDate(date: Date) {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: TZ });
  const day = date.toLocaleDateString("en-CA", { timeZone: TZ });
  return day === today
    ? date.toLocaleTimeString("id-ID", { timeZone: TZ, hour: "2-digit", minute: "2-digit" })
    : date.toLocaleDateString("id-ID", { timeZone: TZ, day: "numeric", month: "short" });
}

export default async function MessagesPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");

  const tab = TABS.find((item) => item.value === (searchParams.status ?? "")) ?? TABS[0];
  const q = (searchParams.q ?? "").trim().slice(0, 100);
  const page = Math.max(1, Number.parseInt(searchParams.page ?? "1", 10) || 1);
  const where: Prisma.MessageWhereInput = {
    AND: [
      tab.where,
      q ? { OR: ["name", "subject", "body", "email", "phone"].map((field) => ({ [field]: { contains: q, mode: "insensitive" } })) } : {},
    ],
  };

  const [messages, total, counts, selected] = await Promise.all([
    prisma.message.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    prisma.message.count({ where }),
    prisma.message.groupBy({ by: ["status"], _count: { _all: true } }),
    searchParams.id ? prisma.message.findUnique({ where: { id: searchParams.id } }) : Promise.resolve(null),
  ]);
  const countOf = (status: MessageStatus) => counts.find((item) => item.status === status)?._count._all ?? 0;
  const unread = countOf("UNREAD");
  const inboxCount = countOf("UNREAD") + countOf("READ") + countOf("REPLIED");
  const tabCount = (value: string) => (value === "" ? inboxCount : countOf(value as MessageStatus));
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const makeHref = (changes: Partial<SearchParams>) => {
    const params = new URLSearchParams();
    const current: SearchParams = { status: tab.value || undefined, q: q || undefined, page: page > 1 ? String(page) : undefined, ...changes };
    for (const [key, value] of Object.entries(current)) if (value) params.set(key, value);
    const query = params.toString();
    return query ? `/admin/pesan?${query}` : "/admin/pesan";
  };

  return (
    <div className="wkd wkd-management">
      <AdminMobileSidebar active="/admin/pesan" unread={unread} />
      <AdminSidebar active="/admin/pesan" unread={unread} />
      <div className="wkd-main">
        <AdminTopbar icon="mail" title="Pesan Masuk" userName={user.name} />
        <main className="wkd-content">
          <section className="kost-page-heading">
            <div>
              <div className="kost-kicker"><span>PESAN WARGA</span></div>
              <h1>Pesan Masuk</h1>
              <p>Pesan yang dikirim warga lewat halaman Kontak di website. Balas lewat WhatsApp atau email, lalu tandai sudah dibalas supaya admin lain tahu pesan itu sudah ditangani.</p>
            </div>
          </section>

          <section className="adm-card adm-filter adm-msg-toolbar" aria-label="Saring pesan">
            <nav className="adm-tabs" aria-label="Status pesan">
              {TABS.map((item) => (
                <Link key={item.value || "inbox"} href={makeHref({ status: item.value || undefined, page: undefined, id: undefined })} className={item.value === tab.value ? "is-active" : ""} aria-current={item.value === tab.value ? "page" : undefined}>
                  {item.label} <b>{tabCount(item.value)}</b>
                </Link>
              ))}
            </nav>
            <form action="/admin/pesan" method="get" className="adm-search" role="search">
              {tab.value && <input type="hidden" name="status" value={tab.value} />}
              <input type="search" name="q" defaultValue={q} placeholder="Cari nama, judul, isi, atau kontak" aria-label="Cari pesan" />
              <button type="submit" className="adm-btn adm-btn-primary">Cari</button>
            </form>
          </section>

          <div className={`adm-msg-layout${selected ? " has-detail" : ""}`}>
            <section className="adm-card adm-msg-list" aria-label="Daftar pesan">
              {messages.length === 0 ? (
                <div className="adm-empty">
                  <b>{q ? "Tidak ada pesan yang cocok." : "Belum ada pesan di sini."}</b>
                  <p>Pesan baru dari halaman Kontak akan muncul otomatis.</p>
                </div>
              ) : (
                <ul>
                  {messages.map((message) => (
                    <li key={message.id}>
                      <Link href={makeHref({ id: message.id })} className={`${message.status === "UNREAD" ? "is-unread" : ""}${selected?.id === message.id ? " is-selected" : ""}`} aria-current={selected?.id === message.id ? "true" : undefined}>
                        <span className="adm-msg-top">
                          <b>{message.name}</b>
                          <time dateTime={message.createdAt.toISOString()}>{shortDate(message.createdAt)}</time>
                        </span>
                        <span className="adm-msg-subject">{message.subject}</span>
                        <span className="adm-msg-preview">{message.body.slice(0, 110)}</span>
                        <span className="adm-msg-meta">
                          <i className={`adm-status s-${message.status.toLowerCase()}`}>{STATUS_LABEL[message.status]}</i>
                          <em>{message.category}</em>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              {totalPages > 1 && (
                <nav className="adm-pagination" aria-label="Halaman pesan">
                  {page > 1 ? <Link href={makeHref({ page: String(page - 1), id: undefined })}>← Sebelumnya</Link> : <span />}
                  <b>{page} / {totalPages}</b>
                  {page < totalPages ? <Link href={makeHref({ page: String(page + 1), id: undefined })}>Berikutnya →</Link> : <span />}
                </nav>
              )}
            </section>

            <section className="adm-card adm-msg-detail" aria-label="Isi pesan">
              {selected ? (
                <>
                  <Link href={makeHref({ id: undefined })} className="adm-msg-back">← Kembali ke daftar</Link>
                  <header>
                    <span className="adm-msg-category">{selected.category}</span>
                    <h2>{selected.subject}</h2>
                    <p>
                      Dari <b>{selected.name}</b> ·{" "}
                      {selected.createdAt.toLocaleString("id-ID", { timeZone: TZ, dateStyle: "long", timeStyle: "short" })} WIB
                    </p>
                  </header>
                  <dl className="adm-msg-contact">
                    <div><dt>WhatsApp</dt><dd>{selected.phone ?? "Tidak diisi"}</dd></div>
                    <div><dt>Email</dt><dd>{selected.email ?? "Tidak diisi"}</dd></div>
                  </dl>
                  <div className="adm-msg-body">{selected.body}</div>
                  <MessageActions
                    id={selected.id}
                    status={selected.status}
                    phone={selected.phone}
                    email={selected.email}
                    name={selected.name}
                    subject={selected.subject}
                    listHref={makeHref({ id: undefined })}
                  />
                </>
              ) : searchParams.id ? (
                <div className="adm-empty"><b>Pesan tidak ditemukan.</b><p>Pesan mungkin sudah dihapus oleh admin lain.</p></div>
              ) : (
                <div className="adm-empty"><b>Pilih pesan untuk membacanya.</b><p>Pesan yang belum dibaca ditandai tebal di daftar.</p></div>
              )}
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}
