import Link from "next/link";
import type { ReactNode } from "react";
import { prisma } from "@/lib/prisma";
import WayKostHeader from "@/components/WayKostHeader";
import WayKostFooter from "@/components/WayKostFooter";
import KostCard, { type PublicKost } from "@/components/KostCard";
import KostInteractiveMap from "@/components/KostInteractiveMap";
import "./home-map.css";
export const dynamic = "force-dynamic";
export default async function Home() {
  const publishedWhere = { status: "TERBIT" as const, deletedAt: null };
  let total = 0, putra = 0, putri = 0, campur = 0, totalRooms = 0, availableRooms = 0, coordinateCount = 0, rtLabels: string[] = [], latest: PublicKost[] = [];
  try {
    const [counts, roomTotals, coordinateRows, latestRows] = await Promise.all([
      prisma.kost.groupBy({ by: ["tipe"], where: publishedWhere, _count: { _all: true } }),
      prisma.kost.aggregate({ where: publishedWhere, _sum: { jumlahKamar: true, kamarTersedia: true } }),
      prisma.kost.findMany({ where: publishedWhere, select: { alamat: true, latitude: true, longitude: true } }),
      prisma.kost.findMany({ where: publishedWhere, orderBy: { createdAt: "desc" }, take: 4 }),
    ]);
    total = counts.reduce((sum, row) => sum + row._count._all, 0);
    putra = counts.find((row) => row.tipe === "PUTRA")?._count._all ?? 0;
    putri = counts.find((row) => row.tipe === "PUTRI")?._count._all ?? 0;
    campur = counts.find((row) => row.tipe === "CAMPUR")?._count._all ?? 0;
    totalRooms = roomTotals._sum.jumlahKamar ?? 0;
    availableRooms = roomTotals._sum.kamarTersedia ?? 0;
    coordinateCount = coordinateRows.filter((row) => Number.isFinite(row.latitude) && Number.isFinite(row.longitude)).length;
    rtLabels = [...new Set(coordinateRows.flatMap((row) => row.alamat.match(/\bRT\s*0?(\d{1,2})\b/gi) ?? []))].sort();
    latest = latestRows as unknown as PublicKost[];
  } catch { /* angka tetap 0 jika database sedang tidak tersedia */ }
  const rtSummary = rtLabels.length ? rtLabels.join(" - ").replace(/RT\s*0?(\d+)/gi, "RT $1") : "Dusun 7";
  const coordinateAccuracy = total ? Math.round((coordinateCount / total) * 100) : 0;
  const cards = latest;
  return <main className="wk-page"><WayKostHeader active="home"/>

    <section className="wk-home-hero">
      <div className="wk-home-rail wk-home-hero-grid">
        <div className="wk-home-hero-copy">
          <div className="wk-home-eyebrow"><Icon name="diamond"/> INISIATIF PEMETAAN DIGITAL WILAYAH DUSUN 7</div>
          <h1>Sistem Informasi &amp; Direktori Kost Dusun 7, Desa<br/>Way Huwi</h1>
          <p>Inisiatif pemetaan spasial dan pendataan digital terpadu hunian indekos di kawasan Dusun 7, Way Huwi, Jati Agung, Lampung Selatan. Menyajikan data lokasi presisi, fasilitas nyata, dan transparansi ketersediaan hunian terdekat dari koridor kampus ITERA.</p>
          <div className="wk-home-hero-actions">
            <Link href="/kost" className="wk-home-btn">Jelajahi Kost <span aria-hidden="true">→</span></Link>
            <Link href="/peta" className="wk-home-btn ghost">Lihat Peta Persebaran <span aria-hidden="true">↗</span></Link>
          </div>
        </div>
        <aside className="wk-home-coverage">
          <div className="wk-home-coverage-head"><span>CAKUPAN WILAYAH</span><b>Live Data</b></div>
          <div className="wk-home-coverage-title"><strong>Dusun 7</strong><small>Way Huwi, Lampung Selatan</small></div>
          <div className="wk-home-coverage-bar"><i style={{ width: "80%" }}/></div>
          <p>{coordinateAccuracy}% data hunian memiliki koordinat dan tercatat di database.</p>
        </aside>
      </div>

      <div className="wk-home-rail">
        <form className="wk-home-search" action="/kost" method="get">
          <label className="wk-home-field" htmlFor="home-q"><span>Nama Kost atau Lokasi</span><input id="home-q" name="q" placeholder="Misal: Pondok Asri, dekat ITERA, Jl. Terusan..."/></label>
          <label className="wk-home-field" htmlFor="home-harga"><span>Rentang Harga</span><select id="home-harga" name="harga" defaultValue=""><option value="">Semua Rentang Harga</option><option>Rp 400.000 - 750.000</option><option>Rp 750.000 - 1.500.000</option></select></label>
          <label className="wk-home-field" htmlFor="home-tipe"><span>Tipe Kost</span><select id="home-tipe" name="tipe" defaultValue=""><option value="">Semua Tipe</option><option value="PUTRA">Putra</option><option value="PUTRI">Putri</option><option value="CAMPUR">Campur</option></select></label>
          <button className="wk-home-search-btn" type="submit"><Icon name="search"/> Cari Kost</button>
        </form>
      </div>
    </section>

    <section className="wk-home-stats">
      <div className="wk-home-rail">
        <Stat icon="building" tag={rtSummary} value={`${total.toLocaleString("id-ID")} Kost`} note="Terdata &amp; terverifikasi lapangan"/>
        <Stat icon="clock" tag="Update Realtime" value={`${totalRooms.toLocaleString("id-ID")} Kamar`} note={`${availableRooms.toLocaleString("id-ID")} kamar tersedia siap huni`}/>
        <Stat icon="pin" tag="GIS Terintegrasi" value={`${coordinateAccuracy}% Akurat`} note={`${coordinateCount} dari ${total} kost memiliki koordinat`}/>
        <Stat icon="shield" tag="Legitimasi" value={`${total.toLocaleString("id-ID")} Terbit`} note="Data kost berstatus publikasi resmi"/>
      </div>
    </section>

    <section className="wk-home-featured">
      <div className="wk-home-rail">
        <div className="wk-home-section-head">
          <div>
            <div className="wk-home-label"><Icon name="diamond"/> PILIHAN TERVERIFIKASI</div>
            <h2>Indekos Rekomendasi di Dusun 7</h2>
            <p>Hunian terpilih dengan ulasan positif, legalitas pendataan warga, dan aksesibilitas prima ke kampus ITERA.</p>
          </div>
          <Link href="/kost">Semua Katalog ({total.toLocaleString("id-ID")} Indekos) <span aria-hidden="true">→</span></Link>
        </div>
        <div className="wk-home-card-grid">{cards.slice(0, 3).map((kost) => <KostCard key={kost.id} kost={kost}/>)}</div>
        {!cards.length && <p className="wk-home-empty">Belum ada data kost terbit.</p>}
      </div>
    </section>

    <section className="wk-home-map-section">
      <div className="wk-home-rail">
        <div className="wk-home-section-head">
          <div>
            <div className="wk-home-label"><Icon name="diamond"/> SIG PERSEBARAN WILAYAH</div>
            <h2>Peta Spasial Dusun 7 Way Huwi</h2>
            <p>Pantau distribusi hunian indekos berdasarkan jarak riil, kepadatan jalan gang, dan orientasi strategis.</p>
          </div>
          <Link href="/peta" className="wk-home-btn"><Icon name="map"/> Buka Peta Interaktif Lengkap</Link>
        </div>
        <div className="wk-home-map">
          <KostInteractiveMap compact/>
          <div className="wk-home-map-legend">
            <span><i className="pin"/>Kost Aktif</span>
            <span><i className="border"/>Batas Dusun 7</span>
            <span><i className="corridor"/>Koridor ITERA</span>
          </div>
        </div>
      </div>
    </section>

    <section className="wk-home-pillars">
      <div className="wk-home-rail">
        <div className="wk-home-section-head">
          <div>
            <div className="wk-home-label"><Icon name="diamond"/> TIGA PILAR PELAYANAN</div>
            <h2>Mengapa Menggunakan Direktori Desa Way Huwi?</h2>
            <p>Bukan sekadar iklan komersial umum. Platform ini dibangun atas komitmen keamanan ketertiban lingkungan dan kemudahan hidup mahasiswa di Dusun 7.</p>
          </div>
        </div>
        <div className="wk-home-pillar-grid">
          <Pillar icon="list" title="Transparansi Data &amp; Harga" body="Semua informasi harga, ketersediaan kamar, dan aturan sewa disinkronkan langsung dengan pemilik hunian tanpa perantara liar atau markup sepihak." items={["Verifikasi harga berkala tiap semester", "Foto asli kondisi interior & fasilitas"]}/>
          <Pillar icon="search" title="Pencarian Mudah untuk Mahasiswa" body="Dilengkapi filter presisi menurut perkiraan waktu tempuh berkendara atau jalan kaki menuju gedung kuliah, rute jalan utama Ryacudu, dan opsi gender." items={["Navigasi langsung via Google Maps", "Koneksi kontak WhatsApp pengelola sah"]}/>
          <Pillar icon="home" title="Integrasi Administrasi Desa" body="Mendukung pelaporan tertib kependudukan pendatang baru bersama Kepala Dusun 7 dan pengurus RT setempat demi menjamin keamanan warga selama tinggal." items={["Pengawasan keamanan lingkungan terpadu", "Dukungan pengaduan resmi pamong desa"]}/>
        </div>
        <div className="wk-home-partner">
          <div className="wk-home-partner-copy"><span className="wk-home-partner-icon" aria-hidden="true"><Icon name="mail"/></span><div><h3>Pemilik Kost di Dusun 7 Belum Terdata?</h3><p>Daftarkan hunian sewa Anda ke sistem informasi resmi desa tanpa biaya administrasi pendaftaran.</p></div></div>
          <Link href="/about#kontak">Hubungi Operator Desa <span aria-hidden="true">→</span></Link>
        </div>
      </div>
    </section>

    <WayKostFooter/>
  </main>;
}

type IconName = "diamond" | "building" | "clock" | "pin" | "shield" | "search" | "map" | "list" | "home" | "mail";
const iconPaths: Record<IconName, ReactNode> = {
  diamond: <path d="M12 3l7 9-7 9-7-9z"/>,
  building: <><path d="M4 21V5l8-2 8 2v16"/><path d="M4 21h16"/><path d="M8 8h2M14 8h2M8 12h2M14 12h2M8 16h2M14 16h2"/></>,
  clock: <><circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/></>,
  pin: <><path d="M12 21s7-6.3 7-12a7 7 0 1 0-14 0c0 5.7 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/></>,
  shield: <><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><path d="M9 12l2 2 4-4"/></>,
  search: <><circle cx="11" cy="11" r="6"/><path d="M16 16l5 5"/></>,
  map: <><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/></>,
  list: <><path d="M5 6h14M5 12h14M5 18h9"/><path d="M19 16l2 2-2 2"/></>,
  home: <><path d="M4 10l8-7 8 7v10h-5v-6H9v6H4z"/></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 6l9 7 9-7"/></>,
};
function Icon({ name }: { name: IconName }) { return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{iconPaths[name]}</svg>; }

function Stat({ icon, tag, value, note }: { icon: IconName; tag: string; value: string; note: string }) { return <article><div className="wk-home-stat-head"><Icon name={icon}/><small>{tag}</small></div><strong>{value}</strong><p>{note}</p></article>; }

function Pillar({ icon, title, body, items }: { icon: IconName; title: string; body: string; items: string[] }) { return <article><span className="wk-home-pillar-icon" aria-hidden="true"><Icon name={icon}/></span><h3>{title}</h3><p>{body}</p><ul>{items.map((item) => <li key={item}><span aria-hidden="true">✓</span>{item}</li>)}</ul></article>; }
