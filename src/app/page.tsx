import Link from "next/link";
import nextDynamic from "next/dynamic";
import { prisma } from "@/lib/prisma";
import type { DatasetMeta } from "@/lib/types";

const LandingMap = nextDynamic(() => import("@/components/LandingMap"), { ssr: false });

export const dynamic = "force-dynamic";

function maxDepthOf(value: unknown) {
  const features = Array.isArray((value as { features?: unknown[] } | null)?.features) ? (value as { features: unknown[] }).features : [];
  const values = features.flatMap((feature) => {
    const props = (feature as { properties?: Record<string, unknown> } | null)?.properties ?? {};
    return [Number(props.depth_min), Number(props.depth_max)].filter(Number.isFinite);
  });
  return values.length ? Math.max(...values) : 0;
}

function depthStatsOf(value: unknown) {
  const features = Array.isArray((value as { features?: unknown[] } | null)?.features)
    ? (value as { features: unknown[] }).features : [];
  const values = [...new Set(features.flatMap((feature) => {
    const props = (feature as { properties?: Record<string, unknown> } | null)?.properties ?? {};
    return [Number(props.depth_min), Number(props.depth_max)].filter(Number.isFinite);
  }))].sort((a, b) => a - b);
  return values.length ? { min: values[0], max: values[values.length - 1], contours: values.length, values } : null;
}

export default async function Home() {
  const datasets = await prisma.dataset.findMany({ where: { isActive: true }, select: { id: true, name: true, category: true, description: true, featureCount: true, bbox: true, legend: true, geojson: true } });
  const mapDatasets: DatasetMeta[] = datasets.map((dataset) => ({
    id: dataset.id,
    name: dataset.name,
    category: dataset.category,
    description: dataset.description,
    featureCount: dataset.featureCount,
    bbox: (dataset.bbox as DatasetMeta["bbox"]) ?? null,
    legend: (dataset.legend as DatasetMeta["legend"]) ?? [],
    depthStats: depthStatsOf(dataset.geojson),
  }));
  const bathymetry = mapDatasets.find((dataset) => dataset.depthStats)?.depthStats;
  const legendValues = bathymetry
    ? [...new Set([bathymetry.min, bathymetry.values[Math.floor(bathymetry.values.length / 3)], bathymetry.values[Math.floor((bathymetry.values.length * 2) / 3)], bathymetry.max].filter(Number.isFinite))]
    : [];
  const featureCount = datasets.reduce((sum, d) => sum + d.featureCount, 0);
  const depthMax = Math.max(...datasets.map((d) => maxDepthOf(d.geojson)), 0);
  const evacuationCount = datasets.filter((d) => /evakuasi/i.test(`${d.name} ${d.category}`)).reduce((sum, d) => sum + d.featureCount, 0);
  const tourismCount = datasets.filter((d) => /wisata|dermaga|fasilitas/i.test(`${d.name} ${d.category}`)).reduce((sum, d) => sum + d.featureCount, 0);
  return <main className="landing-page">
    <header className="landing-nav"><Link href="/" className="landing-brand"><img className="brand-itera" src="/logo/logo_itera.png" alt="Logo ITERA" /><img className="brand-petang" src="/logo/logo_kkn.png" alt="Logo PETANG" /><span>WebGIS <b>PETANG</b></span></Link><nav><Link href="/">Beranda</Link><Link href="#tentang">Tentang</Link><Link href="#profil">Profile Desa</Link><Link href="#kontak">Kontak</Link></nav><Link href="/dashboard" className="landing-nav-cta">Buka WebGIS <span>↗</span></Link></header>

    <section className="landing-hero"><div className="hero-overlay"/><div className="hero-content"><div className="hero-kicker"><i/> SISTEM INFORMASI GEOGRAFIS PESISIR & KELAUTAN DESA BATU MENYAN</div><h1>Selamat Datang di Website GIS<br/><b>PETANG</b></h1><p>Platform geospasial terintegrasi untuk pemetaan batimetri, jalur evakuasi mitigasi bencana tsunami, dan potensi kawasan wisata bahari Teluk Pandan, Kabupaten Pesawaran.</p><div className="hero-actions"><Link href="/dashboard" className="hero-primary">Buka Peta Interaktif</Link><Link href="#profil" className="hero-secondary">Profil Desa</Link></div></div></section>

    <section className="landing-stat-wrap"><div className="landing-stats"><Stat label="KEDALAMAN MAKS." value={`${depthMax.toFixed(1)} m`} note="Palung pesisir Batu Menyan" icon="⌁"/><Stat label="DERMAGA & WISATA" value={`${tourismCount} Titik`} note="Lokasi wisata dan fasilitas" icon="⌂"/><Stat label="JALUR EVAKUASI" value={`${evacuationCount} Fitur`} note="Data rute siap dipantau" icon="✱"/><Stat label="SISTEM KOORDINAT" value="WGS 84" note="Data spasial terkalibrasi" icon="◎"/></div></section>

    <section className="landing-section bathy-section" id="tentang"><div className="landing-container"><h2>Visualisasi Batimetri Teluk Pandan</h2><div className="bathy-preview"><LandingMap datasets={mapDatasets}/><div className="preview-top">PETA INTERAKTIF <b>LIVE MAP</b></div><div className="bathy-legend"><div><b>LEGENDA KEDALAMAN LAUT</b><span className="legend-gradient"/><small>{legendValues.length ? legendValues.map((value, index) => <span key={value}>{value.toFixed(1)} m {index === 0 ? "(Dangkal)" : index === legendValues.length - 1 ? "(Dalam)" : ""}{index < legendValues.length - 1 ? "   " : ""}</span>) : "Data batimetri belum tersedia"}</small></div><Link href="/dashboard">Masuk GIS Lengkap ↗</Link></div></div></div></section>

    <section className="landing-section feature-section"><div className="landing-container"><div className="section-intro"><span>INSTRUMEN MARITIM TERPADU</span><h2>Teknologi Analisis Pesisir untuk<br/>Keberlanjutan Warga</h2><p>Didesain secara khusus untuk mempertemukan kebutuhan nelayan tradisional, pengelola pariwisata bahari, serta tim penanggulangan bencana BPBD.</p></div><div className="feature-grid"><Feature icon="◉" title="Isobath & Batimetri" text="Gradasi kontur kedalaman akurat untuk menentukan wilayah pelayaran aman, karang dangkal, dan perlintasan perahu mesin." note="Klasifikasi Zona"/><Feature icon="◒" title="Dermaga & Pariwisata" text="Pemetaan dermaga penyeberangan Ketapang menuju Pulau Kelagian serta zona rekreasi pantai ramah keluarga." note={`${tourismCount} Lokasi Terverifikasi`}/><Feature icon="!" title="Mitigasi & Evakuasi" text="Jalur cepat penyelamatan tsunami menuju titik kumpul di dataran tinggi desa dengan elevasi aman." note={`${evacuationCount} Data Rute`}/><Feature icon="{}" title="Katalog GeoJSON Terbuka" text="Akses unduhan layer spasial dan metadata geospasial bagi peneliti, universitas, dan dinas perikanan daerah." note="Standar OGC Compliant"/></div></div></section>

    <section className="landing-section profile-section" id="profil"><div className="landing-container profile-grid"><div className="profile-copy"><span className="eyebrow-blue">⌖ REKAM JEJAK LOKAL BATU MENYAN</span><h2>Gerbang Maritim Teluk Lampung yang Berdaya & Waspada</h2><p>Desa Batu Menyan menempati posisi strategis di bibir Teluk Lampung. Melalui WebGIS PETANG, pemerintah desa bersama masyarakat mewujudkan tata kelola pesisir berbasis sains geospasial yang inklusif dan transparan.</p><Info title="Pemberdayaan Nelayan Pesisir" text="Menghindari kandas di karang pasang surut dan memetakan zona tangkap terumbu."/><Info title="Keselamatan Wisatawan Bahari" text="Panduan visual zona aman berenang untuk pelancong Pantai Ketapang."/></div><div className="profile-images"><img className="profile-main-image" src="/logo/main_hero.png" alt="Pesisir Batu Menyan"/><div className="profile-card"><span>AKTIVITAS UTAMA</span><b>Dermaga Ketapang</b><p>Pusat logistik penyeberangan kapal motor wisata bahari Lampung.</p></div></div><div className="profile-side"><div className="profile-card"><span>KAWASAN KONSERVASI</span><b>Gugusan Terumbu Karang</b><p>Zona perlindungan habitat pesisir dangkal kedalaman 1-5 meter.</p></div><img src="/logo/main_hero.png" alt="Kawasan pesisir dan terumbu karang"/></div></div></section>

    <section className="landing-cta"><div><span>AKSES LANGSUNG TANPA UNDUH</span><h2>Mulai Eksplorasi Batimetri & Peta<br/>Wilayah Sekarang</h2><p>Gunakan perangkat komputer atau telepon genggam Anda untuk menjelajahi layer data geospasial real-time Desa Batu Menyan.</p></div><div className="cta-actions"><Link href="/dashboard">◉ &nbsp; Buka Peta Interaktif</Link><Link href="#profil">Profil Desa</Link></div></section>

    <footer className="landing-footer" id="kontak"><div><strong><img src="/logo/logo_kkn.png" alt=""/> WebGIS PETANG</strong><p>Sistem Informasi Geografis Pesisir dan Kelautan Terpadu Desa Batu Menyan, Kecamatan Teluk Pandan, Kabupaten Pesawaran, Lampung.</p></div><div><b>Tautan Pintas</b><Link href="/">Beranda Portal</Link><Link href="#tentang">Tentang Sistem</Link><Link href="#profil">Profil Desa Batu Menyan</Link></div><div><b>Pusat Layanan</b><p>Kantor Pemerintah Desa Batu Menyan, Kec. Teluk Pandan, Kab. Pesawaran, Lampung 35451</p><a href="mailto:gis@batumenyan.desa.id">✉ gis@batumenyan.desa.id</a></div><small className="copyright">© 2025 Pemerintah Desa Batu Menyan · Teluk Pandan, Pesawaran. Hak cipta dilindungi undang-undang.</small></footer>
  </main>;
}

function Stat({ label, value, note, icon }: { label: string; value: string; note: string; icon: string }) { return <article className="landing-stat"><div><span>{label}</span><strong>{value}</strong><p>{note}</p></div><b>{icon}</b></article>; }
function Feature({ icon, title, text, note }: { icon: string; title: string; text: string; note: string }) { return <article className="feature-card"><i>{icon}</i><h3>{title}</h3><p>{text}</p><a href="#tentang">{note} <b>›</b></a></article>; }
function Info({ title, text }: { title: string; text: string }) { return <div className="profile-info"><b>{title}</b><p>{text}</p></div>; }
