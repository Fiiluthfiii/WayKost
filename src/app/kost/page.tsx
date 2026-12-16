import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { FASILITAS, SITE, TIPE_LABEL, monthlyPriceWhere } from "@/lib/site";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import OwnerCallout from "@/components/site/OwnerCallout";
import AutoSubmitSelect from "@/components/site/AutoSubmitSelect";
import KostCard, { KOST_CARD_SELECT, toSiteKost, type SiteKost } from "@/components/site/KostCard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Daftar Kost · WayKost" };

const PAGE_SIZE = 9;
const TIPE_VALUES = ["PUTRI", "PUTRA", "CAMPUR"] as const;
type TipeValue = (typeof TIPE_VALUES)[number];
const HARGA_BUCKETS = [
  { value: "0-750000", label: "Di bawah Rp 750 rb", min: null, max: 750000 },
  { value: "750000-1500000", label: "Rp 750 rb – 1,5 jt", min: 750000, max: 1500000 },
  { value: "1500000-", label: "Di atas Rp 1,5 jt", min: 1500000, max: null },
] as const;
const SORTS = [
  { value: "harga-asc", label: "Harga termurah" },
  { value: "harga-desc", label: "Harga termahal" },
  { value: "terbaru", label: "Baru didata" },
] as const;
type SearchParams = { [key: string]: string | string[] | undefined };

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const many = (v: string | string[] | undefined) => (v == null ? [] : Array.isArray(v) ? v : [v]);

export default async function KostPage({ searchParams }: { searchParams: SearchParams }) {
  const q = (first(searchParams.q) ?? "").trim().slice(0, 100);
  const tipeParam = first(searchParams.tipe) ?? "";
  const tipe = (TIPE_VALUES as readonly string[]).includes(tipeParam) ? (tipeParam as TipeValue) : "";
  const hargaParam = first(searchParams.harga) ?? "";
  const bucket = HARGA_BUCKETS.find((item) => item.value === hargaParam);
  const harga = bucket?.value ?? "";
  const sortParam = first(searchParams.sort) ?? "";
  const sort = SORTS.some((item) => item.value === sortParam) ? sortParam : "harga-asc";
  const kosong = first(searchParams.kosong) === "1";
  const fasilitas = [...new Set(many(searchParams.fasilitas))].filter((v) => (FASILITAS as readonly string[]).includes(v));
  const page = Math.max(1, Number.parseInt(first(searchParams.page) ?? "1", 10) || 1);

  const published: Prisma.KostWhereInput = { status: "TERBIT", deletedAt: null };
  const where: Prisma.KostWhereInput = { ...published };
  if (q) where.OR = [{ nama: { contains: q, mode: "insensitive" } }, { alamat: { contains: q, mode: "insensitive" } }];
  if (tipe) where.tipe = tipe;
  if (bucket) where.AND = [monthlyPriceWhere(bucket.min, bucket.max)];
  if (kosong) where.kamarTersedia = { gt: 0 };
  if (fasilitas.length) where.fasilitas = { hasEvery: fasilitas };
  const orderBy: Prisma.KostOrderByWithRelationInput = sort === "terbaru" ? { createdAt: "desc" } : { hargaMin: sort === "harga-desc" ? "desc" : "asc" };

  let total = 0;
  let allCount = 0;
  let emptyRooms = 0;
  let rows: SiteKost[] = [];
  let failed = false;
  try {
    const [count, everything, rooms] = await Promise.all([
      prisma.kost.count({ where }),
      prisma.kost.count({ where: published }),
      prisma.kost.aggregate({ where: published, _sum: { kamarTersedia: true } }),
    ]);
    total = count; allCount = everything; emptyRooms = rooms._sum.kamarTersedia ?? 0;
  } catch { failed = true; }

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  if (!failed) {
    try {
      const start = (currentPage - 1) * PAGE_SIZE;
      if (sort === "terbaru") {
        const found = await prisma.kost.findMany({ where, orderBy, skip: start, take: PAGE_SIZE, select: KOST_CARD_SELECT });
        rows = found.map(toSiteKost);
      } else {
        // Urut harga: kost yang harganya belum didata (0) selalu di akhir, bukan dianggap "termurah".
        const pricedWhere: Prisma.KostWhereInput = { AND: [where, { hargaMin: { gt: 0 } }] };
        const pricedCount = await prisma.kost.count({ where: pricedWhere });
        const priced = start < pricedCount
          ? await prisma.kost.findMany({ where: pricedWhere, orderBy, skip: start, take: PAGE_SIZE, select: KOST_CARD_SELECT })
          : [];
        const remaining = PAGE_SIZE - priced.length;
        const unpriced = remaining > 0
          ? await prisma.kost.findMany({ where: { AND: [where, { hargaMin: { lte: 0 } }] }, orderBy: { nama: "asc" }, skip: Math.max(0, start - pricedCount), take: remaining, select: KOST_CARD_SELECT })
          : [];
        rows = [...priced, ...unpriced].map(toSiteKost);
      }
    } catch { failed = true; }
  }

  const state = { q, tipe, harga, sort, kosong, fasilitas };
  const hrefWith = (patch: Partial<typeof state> & { page?: number }) => {
    const next = { ...state, ...patch };
    const params = new URLSearchParams();
    if (next.q) params.set("q", next.q);
    if (next.tipe) params.set("tipe", next.tipe);
    if (next.harga) params.set("harga", next.harga);
    if (next.sort !== "harga-asc") params.set("sort", next.sort);
    if (next.kosong) params.set("kosong", "1");
    for (const item of next.fasilitas) params.append("fasilitas", item);
    if (patch.page && patch.page > 1) params.set("page", String(patch.page));
    const query = params.toString();
    return query ? `/kost?${query}` : "/kost";
  };

  const chips: { label: string; href: string }[] = [
    ...(q ? [{ label: `“${q}”`, href: hrefWith({ q: "" }) }] : []),
    ...(tipe ? [{ label: `Kost ${TIPE_LABEL[tipe].toLowerCase()}`, href: hrefWith({ tipe: "" }) }] : []),
    ...(bucket ? [{ label: bucket.label, href: hrefWith({ harga: "" }) }] : []),
    ...(kosong ? [{ label: "Masih ada kamar", href: hrefWith({ kosong: false }) }] : []),
    ...fasilitas.map((item) => ({ label: item, href: hrefWith({ fasilitas: fasilitas.filter((v) => v !== item) }) })),
  ];
  const from = total ? (currentPage - 1) * PAGE_SIZE + 1 : 0;
  const to = Math.min(currentPage * PAGE_SIZE, total);
  const pageNumbers = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => pages <= 7 || n === 1 || n === pages || Math.abs(n - currentPage) <= 1);

  return (
    <main className="s">
      <SiteHeader active="kost" />

      <section className="s-pagehead">
        <div className="s-rail">
          <nav className="s-crumb" aria-label="Lokasi halaman"><Link href="/">Beranda</Link><span aria-hidden="true">/</span><span>Daftar kost</span></nav>
          <h1>Daftar Kost {SITE.hamlet}</h1>
          <p>{allCount.toLocaleString("id-ID")} kost terdata · <b className="s-green">{emptyRooms.toLocaleString("id-ID")} kamar kosong</b> saat ini</p>
        </div>
      </section>

      <div className="s-rail s-list-layout">
        <div className="s-filter-wrap">
          {/* Di ponsel filter disembunyikan dan dibuka lewat tombol ini (tanpa JavaScript). */}
          <input type="checkbox" id="s-filter-toggle" className="s-filter-toggle" />
          <label htmlFor="s-filter-toggle" className="s-filter-open">Filter &amp; cari{chips.length ? ` · ${chips.length} aktif` : ""}</label>
          <form id="kost-filter" className="s-filter" action="/kost" method="get" role="search">
            <label className="s-input-label">
              <span>Cari nama kost atau jalan</span>
              <input name="q" type="search" defaultValue={q} placeholder="Contoh: Gg. Kemang" />
            </label>

            <fieldset>
              <legend>Untuk</legend>
              <div className="s-segment">
                {[{ value: "", label: "Semua" }, ...TIPE_VALUES.map((v) => ({ value: v, label: TIPE_LABEL[v] }))].map((option) => (
                  <label key={option.label}>
                    <input type="radio" name="tipe" value={option.value} defaultChecked={tipe === option.value} />
                    <span>{option.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend>Kisaran harga</legend>
              <label className="s-check"><input type="radio" name="harga" value="" defaultChecked={!harga} /> Semua harga</label>
              {HARGA_BUCKETS.map((item) => (
                <label key={item.value} className="s-check"><input type="radio" name="harga" value={item.value} defaultChecked={harga === item.value} /> {item.label}</label>
              ))}
            </fieldset>

            <fieldset>
              <legend>Ketersediaan</legend>
              <label className="s-check"><input type="checkbox" name="kosong" value="1" defaultChecked={kosong} /> Hanya yang masih ada kamar kosong</label>
            </fieldset>

            <fieldset>
              <legend>Fasilitas</legend>
              <div className="s-check-list">
                {FASILITAS.map((item) => (
                  <label key={item} className="s-check"><input type="checkbox" name="fasilitas" value={item} defaultChecked={fasilitas.includes(item)} /> {item}</label>
                ))}
              </div>
            </fieldset>

            <input type="hidden" name="sort" value={sort} />
            <div className="s-filter-actions">
              <button type="submit" className="s-btn s-btn-blue">Terapkan filter</button>
              {chips.length > 0 && <Link href="/kost" className="s-link">Hapus semua filter</Link>}
            </div>
          </form>
        </div>

        <section className="s-results" aria-label="Hasil pencarian kost">
          <div className="s-results-bar">
            <p aria-live="polite">{total ? <>Menampilkan <b>{from}–{to}</b> dari <b>{total}</b> kost</> : "Tidak ada hasil"}</p>
            <form action="/kost" method="get" className="s-sort">
              {q && <input type="hidden" name="q" value={q} />}
              {tipe && <input type="hidden" name="tipe" value={tipe} />}
              {harga && <input type="hidden" name="harga" value={harga} />}
              {kosong && <input type="hidden" name="kosong" value="1" />}
              {fasilitas.map((item) => <input key={item} type="hidden" name="fasilitas" value={item} />)}
              <label>
                <span>Urutkan</span>
                <AutoSubmitSelect name="sort" defaultValue={sort}>
                  {SORTS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                </AutoSubmitSelect>
              </label>
              <noscript><button type="submit">Urutkan</button></noscript>
            </form>
          </div>

          {chips.length > 0 && (
            <ul className="s-chips" aria-label="Filter aktif">
              {chips.map((chip) => <li key={chip.label}><Link href={chip.href} aria-label={`Hapus filter ${chip.label}`}>{chip.label} <span aria-hidden="true">×</span></Link></li>)}
            </ul>
          )}

          {failed ? (
            <div className="s-empty"><b>Data belum bisa dimuat.</b><p>Coba muat ulang halaman beberapa saat lagi.</p></div>
          ) : rows.length ? (
            <ul className="s-cards s-cards-list">
              {rows.map((kost) => <li key={kost.id}><KostCard kost={kost} /></li>)}
            </ul>
          ) : (
            <div className="s-empty">
              <b>Tidak ada kost yang cocok.</b>
              <p>Coba kurangi filter fasilitas atau pilih kisaran harga lain.</p>
              <Link href="/kost" className="s-btn" style={{ marginTop: 16 }}>Lihat semua kost</Link>
            </div>
          )}

          {pages > 1 && (
            <nav className="s-pager" aria-label="Halaman hasil">
              {currentPage > 1 ? <Link href={hrefWith({ page: currentPage - 1 })} rel="prev">← Sebelumnya</Link> : <span aria-disabled="true">← Sebelumnya</span>}
              <ol>
                {pageNumbers.map((n, i) => (
                  <li key={n}>
                    {i > 0 && n - pageNumbers[i - 1] > 1 && <span className="s-pager-gap">…</span>}
                    <Link href={hrefWith({ page: n })} aria-current={n === currentPage ? "page" : undefined}>{n}</Link>
                  </li>
                ))}
              </ol>
              {currentPage < pages ? <Link href={hrefWith({ page: currentPage + 1 })} rel="next">Berikutnya →</Link> : <span aria-disabled="true">Berikutnya →</span>}
            </nav>
          )}
        </section>
      </div>

      <OwnerCallout />
      <SiteFooter />
    </main>
  );
}
