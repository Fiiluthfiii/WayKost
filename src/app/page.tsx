import Link from "next/link";
import { prisma } from "@/lib/prisma";
import LandingNav from "@/components/LandingNav";

export const dynamic = "force-dynamic";

function maxDepthOf(value: unknown) {
  const features = Array.isArray((value as { features?: unknown[] } | null)?.features) ? (value as { features: unknown[] }).features : [];
  const values = features.flatMap((feature) => {
    const props = (feature as { properties?: Record<string, unknown> } | null)?.properties ?? {};
    return [Number(props.depth_min), Number(props.depth_max)].filter(Number.isFinite);
  });
  return values.length ? Math.max(...values) : 0;
}

export default async function Home() {
  const datasets = await prisma.dataset.findMany({ where: { isActive: true }, select: { name: true, category: true, featureCount: true, geojson: true } });
  const depthMax = Math.max(...datasets.map((d) => maxDepthOf(d.geojson)), 0);
  const evacuationCount = datasets.filter((d) => /evakuasi/i.test(`${d.name} ${d.category}`)).reduce((sum, d) => sum + d.featureCount, 0);
  const tourismCount = datasets.filter((d) => /pantai|pulau|air\s+terjun|dermaga|wisata|fasilitas/i.test(`${d.name} ${d.category}`)).reduce((sum, d) => sum + d.featureCount, 0);
  const currentMonth = new Date().getMonth() + 1;
  const currentWindrose = (await prisma.$queryRaw<Array<{ month: number; dominantDirection: string; dominantFrequency: string }>>`SELECT "month", "dominantDirection", "dominantFrequency" FROM "Windrose" WHERE "month" = ${currentMonth} LIMIT 1`)[0] ?? null;
  const monthNames = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  const windroseValue = currentWindrose ? `${currentWindrose.dominantDirection} · ${currentWindrose.dominantFrequency}` : "Belum ada data";
  const windroseNote = currentWindrose ? `Windrose ${monthNames[currentMonth - 1]}` : `Data windrose ${monthNames[currentMonth - 1]} belum tersedia`;
  return <main className="landing-page">
    <LandingNav />
    <header className="landing-nav fixed-landing-nav"><Link href="/" className="landing-brand"><img className="brand-itera" src="/logo/logo_itera.png" alt="Logo ITERA"/><img className="brand-petang" src="/logo/logo_kkn.png" alt="Logo PETANG"/><span>WebGIS <b>PETANG</b></span></Link><nav><Link href="/">Beranda</Link><Link href="/about">Tentang</Link><Link href="/profile">Profile Desa</Link><Link href="/contact">Kontak</Link></nav><Link href="/dashboard" className="landing-nav-cta">Buka WebGIS ↗</Link></header>
     <section className="landing-hero"><div className="hero-overlay"/><div className="hero-content"><div className="hero-kicker"><i/> SISTEM INFORMASI GEOGRAFIS PESISIR & KELAUTAN DESA BATU MENYAN</div><h1>Selamat Datang di Website GIS<br/><b>PETANG</b></h1><p>Platform geospasial terintegrasi untuk pemetaan batimetri, jalur evakuasi mitigasi bencana tsunami, dan potensi kawasan wisata bahari Teluk Pandan, Kabupaten Pesawaran.</p><div className="hero-actions"><Link href="/dashboard" className="hero-primary">Buka Peta Interaktif</Link><Link href="/profile" className="hero-secondary">Profil Desa</Link></div></div></section>
     <section className="landing-stat-wrap"><div className="landing-stats"><Stat label="KEDALAMAN MAKS." value={`${depthMax.toFixed(1)} m`} note="Palung pesisir Batu Menyan" icon="⌁"/><Stat label="DERMAGA & WISATA" value={`${tourismCount} Titik`} note="Pantai, pulau, air terjun, dan dermaga" icon="⌂"/><Stat label="DATA ANGIN / WINDROSE" value={windroseValue} note={windroseNote} icon="≋"/><Stat label="SISTEM KOORDINAT" value="WGS 84" note="Data spasial terkalibrasi" icon="◎"/></div></section>
    <section className="landing-section feature-section" id="tentang"><div className="landing-container"><div className="section-intro"><span>INSTRUMEN MARITIM TERPADU</span><h2>Teknologi Analisis Pesisir untuk<br/>Keberlanjutan Warga</h2><p>Didesain secara khusus untuk mempertemukan kebutuhan nelayan tradisional, pengelola pariwisata bahari, serta tim penanggulangan bencana BPBD.</p></div><div className="feature-grid"><Feature icon="◉" title="Isobath & Batimetri" text="Gradasi kontur kedalaman akurat untuk menentukan wilayah pelayaran aman, karang dangkal, dan perlintasan perahu mesin." note="Klasifikasi Zona"/><Feature icon="◒" title="Dermaga & Pariwisata" text="Pemetaan dermaga penyeberangan Ketapang menuju Pulau Kelagian serta zona rekreasi pantai ramah keluarga." note={`${tourismCount} Lokasi Terverifikasi`}/><Feature icon="!" title="Mitigasi & Evakuasi" text="Jalur cepat penyelamatan tsunami menuju titik kumpul di dataran tinggi desa dengan elevasi aman." note={`${evacuationCount} Data Rute`}/><Feature icon="{}" title="Katalog GeoJSON Terbuka" text="Akses unduhan layer spasial dan metadata geospasial bagi peneliti, universitas, dan dinas perikanan daerah." note="Standar OGC Compliant"/></div></div></section>
    <section className="landing-cta"><div><span>AKSES LANGSUNG TANPA UNDUH</span><h2>Mulai Eksplorasi Batimetri & Peta<br/>Wilayah Sekarang</h2><p>Gunakan perangkat komputer atau telepon genggam Anda untuk menjelajahi layer data geospasial real-time Desa Batu Menyan.</p></div><div className="cta-actions"><Link href="/dashboard">◉ &nbsp; Buka Peta Interaktif</Link><Link href="/profile">Profil Desa</Link></div></section>
    <footer className="landing-footer"><div><strong><img src="/logo/logo_kkn.png" alt=""/> WebGIS PETANG</strong><p>Sistem Informasi Geografis Pesisir dan Kelautan Terpadu Desa Batu Menyan, Kecamatan Teluk Pandan, Kabupaten Pesawaran, Lampung.</p></div><div><b>Tautan Pintas</b><Link href="/">Beranda Portal</Link><Link href="#tentang">Tentang Sistem</Link><Link href="/profile">Profil Desa Batu Menyan</Link></div><div><b>Pusat Layanan</b><p>Kantor Pemerintah Desa Batu Menyan, Kec. Teluk Pandan, Kab. Pesawaran, Lampung 35450</p><a href="mailto:gis@batumenyan.desa.id">✉ gis@batumenyan.desa.id</a></div><small className="copyright">© 2025 Pemerintah Desa Batu Menyan · Teluk Pandan, Pesawaran.</small></footer>
  </main>;
}

function Stat({ label, value, note, icon }: { label: string; value: string; note: string; icon: string }) { return <article className="landing-stat"><div><span>{label}</span><strong>{value}</strong><p>{note}</p></div><b>{icon}</b></article>; }
function Feature({ icon, title, text, note: _note }: { icon: string; title: string; text: string; note: string }) { return <article className="feature-card"><i>{icon}</i><h3>{title}</h3><p>{text}</p></article>; }
