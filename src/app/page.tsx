import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { SITE } from "@/lib/site";
import HomeKostMap from "@/components/HomeKostMap";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import OwnerCallout from "@/components/site/OwnerCallout";
import KostCard, { KOST_CARD_SELECT, toSiteKost, type SiteKost } from "@/components/site/KostCard";

export const dynamic = "force-dynamic";

export default async function Home() {
  const published = { status: "TERBIT" as const, deletedAt: null };
  let total = 0;
  let byType = { PUTRA: 0, PUTRI: 0, CAMPUR: 0 };
  let availableRooms = 0;
  let lastUpdate: Date | null = null;
  let latest: SiteKost[] = [];

  try {
    const [counts, rooms, newest, rows] = await Promise.all([
      prisma.kost.groupBy({ by: ["tipe"], where: published, _count: { _all: true } }),
      prisma.kost.aggregate({ where: published, _sum: { kamarTersedia: true } }),
      prisma.kost.findFirst({ where: published, orderBy: { updatedAt: "desc" }, select: { updatedAt: true } }),
      prisma.kost.findMany({ where: published, orderBy: { createdAt: "desc" }, take: 6, select: KOST_CARD_SELECT }),
    ]);
    for (const row of counts) byType = { ...byType, [row.tipe]: row._count._all };
    total = counts.reduce((sum, row) => sum + row._count._all, 0);
    availableRooms = rooms._sum.kamarTersedia ?? 0;
    lastUpdate = newest?.updatedAt ?? null;
    latest = rows.map(toSiteKost);
  } catch {
    /* Database tidak tersedia: halaman tetap tampil dengan angka kosong. */
  }

  const lastUpdateLabel = lastUpdate
    ? lastUpdate.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })
    : "belum ada data";

  return (
    <main className="s">
      <SiteHeader active="home" />

      <section className="s-hero">
        <div className="s-rail s-hero-grid">
          <div className="s-hero-copy">
            <p className="s-place">{SITE.hamlet}, {SITE.village} · {SITE.district}</p>
            <h1>Cari kost di Way Huwi, langsung dari data desa.</h1>
            <p className="s-lead">
              Setiap kost di sini didata oleh operator {SITE.hamlet}. Lihat harga, kamar yang masih kosong,
              dan lokasinya di peta, lalu hubungi pemiliknya langsung tanpa perantara.
            </p>

            <form className="s-search" action="/kost" method="get" role="search">
              <label className="s-field s-field-q">
                <span>Nama kost atau jalan</span>
                <input name="q" placeholder="Contoh: Jl. Terusan Ryacudu" autoComplete="off" />
              </label>
              <label className="s-field">
                <span>Untuk</span>
                <select name="tipe" defaultValue="">
                  <option value="">Semua</option>
                  <option value="PUTRI">Putri</option>
                  <option value="PUTRA">Putra</option>
                  <option value="CAMPUR">Campur</option>
                </select>
              </label>
              <label className="s-field">
                <span>Harga per bulan</span>
                <select name="harga" defaultValue="">
                  <option value="">Semua harga</option>
                  <option value="0-750000">Di bawah Rp 750 rb</option>
                  <option value="750000-1500000">Rp 750 rb – 1,5 jt</option>
                  <option value="1500000-">Di atas Rp 1,5 jt</option>
                </select>
              </label>
              <button type="submit">Cari kost</button>
            </form>

            <div className="s-quick" aria-label="Pencarian cepat">
              <span>Langsung lihat:</span>
              <Link href="/kost?tipe=PUTRI">Kost putri</Link>
              <Link href="/kost?tipe=PUTRA">Kost putra</Link>
              <Link href="/kost?tipe=CAMPUR">Kost campur</Link>
              <Link href="/kost?kosong=1">Masih ada kamar</Link>
            </div>
          </div>

          <aside className="s-board" aria-labelledby="s-board-title">
            <div className="s-board-head">
              <h2 id="s-board-title">Papan Info {SITE.hamlet}</h2>
              <span>Diperbarui {lastUpdateLabel}</span>
            </div>
            <dl className="s-board-figures">
              <div>
                <dt>Kamar kosong saat ini</dt>
                <dd>{availableRooms.toLocaleString("id-ID")}</dd>
              </div>
              <div>
                <dt>Kost terdata</dt>
                <dd>{total.toLocaleString("id-ID")}</dd>
              </div>
            </dl>
            <ul className="s-board-types">
              <li><i className="t-putri" />Putri <b>{byType.PUTRI}</b></li>
              <li><i className="t-putra" />Putra <b>{byType.PUTRA}</b></li>
              <li><i className="t-campur" />Campur <b>{byType.CAMPUR}</b></li>
            </ul>
            <div className="s-board-note">
              <b>Baru pindah ke {SITE.hamlet}?</b>
              <p>Laporkan diri ke Ketua RT tempat Anda tinggal agar tercatat sebagai warga pendatang.</p>
            </div>
          </aside>
        </div>
      </section>

      <section className="s-section">
        <div className="s-rail">
          <div className="s-section-head">
            <div>
              <h2>Kost yang baru didata</h2>
              <p>Data diambil dari hasil pendataan operator dusun di lapangan.</p>
            </div>
            <Link href="/kost" className="s-link">Lihat semua kost →</Link>
          </div>

          {latest.length ? (
            <ul className="s-cards">
              {latest.map((kost) => <li key={kost.id}><KostCard kost={kost} /></li>)}
            </ul>
          ) : (
            <div className="s-empty">
              <b>Belum ada kost yang diterbitkan.</b>
              <p>Operator dusun sedang melakukan pendataan. Silakan kembali lagi nanti.</p>
            </div>
          )}
        </div>
      </section>

      <section className="s-section s-section-map">
        <div className="s-rail s-map-grid">
          <div className="s-map-copy">
            <h2>Lihat letaknya di peta</h2>
            <p>Setiap titik adalah satu kost. Ketuk titiknya untuk melihat nama dan harga, lalu buka detailnya.</p>
            <ul className="s-legend">
              <li><i className="t-putri" />Kost putri</li>
              <li><i className="t-putra" />Kost putra</li>
              <li><i className="t-campur" />Kost campur</li>
            </ul>
            <Link href="/peta" className="s-btn">Buka peta lengkap</Link>
          </div>
          <HomeKostMap />
        </div>
      </section>

      <section className="s-section">
        <div className="s-rail">
          <div className="s-section-head">
            <div>
              <h2>Cara mencari kost</h2>
              <p>Tidak perlu daftar akun. Semua informasi bisa dilihat siapa saja.</p>
            </div>
          </div>
          <ol className="s-steps">
            <li>
              <h3>Cari dan saring</h3>
              <p>Ketik nama kost atau jalan, lalu pilih putra, putri, atau campur dan kisaran harga yang sesuai.</p>
            </li>
            <li>
              <h3>Cek lokasi dan fasilitas</h3>
              <p>Buka halaman detail untuk melihat fasilitas, jumlah kamar kosong, dan titik lokasinya di peta.</p>
            </li>
            <li>
              <h3>Hubungi pemilik</h3>
              <p>Jika pemilik mengizinkan, nomor WhatsApp-nya tampil di halaman detail. Tanyakan langsung soal sewa.</p>
            </li>
          </ol>
        </div>
      </section>

      <OwnerCallout />
      <SiteFooter />
    </main>
  );
}

