import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import WayKostHeader from "@/components/WayKostHeader";
import WayKostFooter from "@/components/WayKostFooter";
import KostCard, { demoKosts, type PublicKost } from "@/components/KostCard";
import KostFilterBar, { type KostFilterState } from "@/components/KostFilterBar";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 6;
const TIPE_VALUES = ["PUTRA", "PUTRI", "CAMPUR"] as const;
type TipeKostValue = (typeof TIPE_VALUES)[number];
// Chip labels are also the stored `Kost.fasilitas` values.
const FACILITY_CHIPS = ["WiFi", "Kamar Mandi Dalam", "Kasur", "Lemari", "AC", "Dapur Bersama", "Parkir Motor/Mobil"] as const;
const HARGA_BUCKETS: { value: string; label: string; min: number | null; max: number | null }[] = [
  { value: "0-750000", label: "Rp 0 - 750.000", min: null, max: 750000 },
  { value: "750000-1500000", label: "Rp 750.000 - 1.500.000", min: 750000, max: 1500000 },
  { value: "1500000-", label: "Di atas Rp 1.500.000", min: 1500000, max: null },
];
const SORT_VALUES = ["harga-asc", "harga-desc", "terbaru"] as const;
type SearchParams = { [key: string]: string | string[] | undefined };

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function many(value: string | string[] | undefined) {
  return value == null ? [] : Array.isArray(value) ? value : [value];
}

function hargaRange(value: string): Prisma.IntFilter | null {
  const bucket = HARGA_BUCKETS.find((item) => item.value === value);
  if (!bucket) return null;
  return { ...(bucket.min != null ? { gte: bucket.min } : {}), ...(bucket.max != null ? { lt: bucket.max } : {}) };
}

// Demo fallback stores short facility names; map chips onto them so filters stay observable without DB rows.
const DEMO_ALIASES: Record<string, string[]> = {
  "Kamar Mandi Dalam": ["Kamar Mandi Dalam", "KM Dalam"],
  "Dapur Bersama": ["Dapur Bersama", "Dapur"],
  "Parkir Motor/Mobil": ["Parkir Motor/Mobil", "Parkir"],
};

function demoResults(filters: KostFilterState): PublicKost[] {
  const q = filters.q.toLowerCase();
  const range = hargaRange(filters.harga);
  return demoKosts()
    .filter((kost) => !q || kost.nama.toLowerCase().includes(q) || kost.alamat.toLowerCase().includes(q))
    .filter((kost) => !filters.tipe || kost.tipe === filters.tipe)
    .filter((kost) => !range || ((range.gte != null ? kost.hargaMin >= range.gte : true) && (range.lt != null ? kost.hargaMin < range.lt : true)))
    .filter((kost) => !filters.fasilitas.length || filters.fasilitas.every((chip) => (kost.fasilitas ?? []).some((value) => value === chip || (DEMO_ALIASES[chip] ?? []).includes(value))))
    .sort((a, b) => (filters.sort === "harga-desc" ? b.hargaMin - a.hargaMin : filters.sort === "harga-asc" ? a.hargaMin - b.hargaMin : 0));
}

export default async function KostPage({ searchParams }: { searchParams: SearchParams }) {
  const q = (first(searchParams.q) ?? "").trim();
  const tipeParam = first(searchParams.tipe) ?? "";
  const tipe = (TIPE_VALUES as readonly string[]).includes(tipeParam) ? (tipeParam as TipeKostValue) : "";
  const hargaParam = first(searchParams.harga) ?? "";
  const harga = HARGA_BUCKETS.some((bucket) => bucket.value === hargaParam) ? hargaParam : "";
  const sortParam = first(searchParams.sort) ?? "";
  const sort = (SORT_VALUES as readonly string[]).includes(sortParam) ? sortParam : "harga-asc";
  const fasilitas = [...new Set(many(searchParams.fasilitas))].filter((value) => (FACILITY_CHIPS as readonly string[]).includes(value));
  const page = Math.max(1, Number.parseInt(first(searchParams.page) ?? "1", 10) || 1);

  const filters: KostFilterState = { q, tipe, harga, sort, fasilitas };

  const where: Prisma.KostWhereInput = { status: "TERBIT", deletedAt: null };
  if (q) where.OR = [{ nama: { contains: q, mode: "insensitive" } }, { alamat: { contains: q, mode: "insensitive" } }];
  if (tipe) where.tipe = tipe;
  const range = harga ? hargaRange(harga) : null;
  if (range) where.hargaMin = range;
  if (fasilitas.length) where.fasilitas = { hasEvery: fasilitas };
  const orderBy: Prisma.KostOrderByWithRelationInput = sort === "terbaru" ? { createdAt: "desc" } : { hargaMin: sort === "harga-desc" ? "desc" : "asc" };

  let total = 0;
  let rows: PublicKost[] = [];
  try { total = await prisma.kost.count({ where }); } catch { /* fallback visual saat database belum berisi data */ }

  const demo = total === 0;
  const demoRows = demo ? demoResults(filters) : [];
  const count = demo ? demoRows.length : total;
  const pages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const currentPage = Math.min(page, pages);

  if (!demo) {
    try {
      rows = await prisma.kost.findMany({ where, orderBy, skip: (currentPage - 1) * PAGE_SIZE, take: PAGE_SIZE }) as unknown as PublicKost[];
    } catch { /* fallback visual saat database belum berisi data */ }
  }

  const cards = demo ? demoRows.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE) : rows;

  const pageHref = (target: number) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (tipe) params.set("tipe", tipe);
    if (harga) params.set("harga", harga);
    if (sort !== "harga-asc") params.set("sort", sort);
    for (const facility of fasilitas) params.append("fasilitas", facility);
    if (target > 1) params.set("page", String(target));
    const query = params.toString();
    return query ? `/kost?${query}` : "/kost";
  };

  const pageNumbers = Array.from({ length: pages }, (_, index) => index + 1).filter((value) => pages <= 5 || Math.abs(value - currentPage) <= 1 || value === 1 || value === pages);

  return (
    <main className="wk-page">
      <WayKostHeader active="kost"/>

      <section className="wk-list-hero">
        <div className="wk-list-rail wk-list-hero-grid">
          <div>
            <div className="wk-list-kicker">
              <span className="wk-list-kicker-chip"><i aria-hidden="true"/> Direktori Resmi Wilayah Dusun 7</span>
              <span className="wk-list-kicker-sep" aria-hidden="true">•</span>
              <span className="wk-list-kicker-note">Data Diperbarui Mingguan</span>
            </div>
            <h1>Temukan Kost di Way Huwi</h1>
            <p>Eksplorasi direktori hunian kost terdata dan terverifikasi di Dusun 7, Desa Way Huwi, Lampung Selatan.</p>
          </div>
          <div className="wk-list-hero-card">
            <span className="wk-list-hero-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-6 9 6"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/></svg>
            </span>
            <div>
              <strong>48 Kost</strong>
              <small>Terdata di Peta SIG Dusun 7</small>
            </div>
          </div>
        </div>
      </section>

      <KostFilterBar state={filters} facilities={FACILITY_CHIPS} hargaBuckets={HARGA_BUCKETS}/>

      <section className="wk-list-rail">
        <div className="wk-list-results">
          <div className="wk-list-count">
            <span>Menampilkan {cards.length} dari {count} kost terdaftar</span>
            <i aria-hidden="true"/>
            <small>Zona Dusun 7 Way Huwi</small>
          </div>
          <div className="wk-list-view">
            <Link href="/kost" className="is-active" aria-current="page">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/></svg>
              Grid
            </Link>
            <Link href="/peta">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/></svg>
              Peta SIG
            </Link>
          </div>
        </div>

        {cards.length ? (
          <div className="wk-list-grid">{cards.map((kost, index) => <KostCard key={kost.id} kost={kost} index={index}/>)}</div>
        ) : (
          <div className="wk-list-empty">
            <b>Tidak ada kost yang cocok</b>
            <p>Ubah kata kunci, rentang harga, tipe, atau fasilitas yang dipilih.</p>
            <Link href="/kost">Reset filter</Link>
          </div>
        )}

        <div className="wk-list-owner">
          <div className="wk-list-owner-copy">
            <span className="wk-list-owner-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 21V5l8-2 8 2v16"/><path d="M4 21h16"/><path d="M8 8h2M14 8h2M8 12h2M14 12h2M8 16h2M14 16h2"/></svg>
            </span>
            <div>
              <h2>Pemilik Kost di Dusun 7 Way Huwi?</h2>
              <p>Daftarkan hunian indekos Anda agar terverifikasi dan masuk dalam sistem informasi spasial desa secara gratis.</p>
            </div>
          </div>
          <Link href="/about#kontak">Daftarkan Hunian Kost</Link>
        </div>

        <div className="wk-list-pagination">
          <span>Menampilkan halaman {currentPage} dari {pages}</span>
          <div className="wk-list-pages">
            {currentPage > 1 ? <Link className="wk-list-page-btn" href={pageHref(currentPage - 1)} rel="prev">‹ Sebelumnya</Link> : <span className="wk-list-page-btn is-disabled" aria-disabled="true">‹ Sebelumnya</span>}
            {pageNumbers.map((value) => (
              <Link key={value} href={pageHref(value)} className={`wk-list-page${value === currentPage ? " is-active" : ""}`} aria-current={value === currentPage ? "page" : undefined}>{value}</Link>
            ))}
            {currentPage < pages ? <Link className="wk-list-page-btn" href={pageHref(currentPage + 1)} rel="next">Selanjutnya ›</Link> : <span className="wk-list-page-btn is-disabled" aria-disabled="true">Selanjutnya ›</span>}
          </div>
        </div>
      </section>

      <WayKostFooter/>
    </main>
  );
}
