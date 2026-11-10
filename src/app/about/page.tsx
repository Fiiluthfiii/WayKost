import Link from "next/link";
import { prisma } from "@/lib/prisma";
import AboutSection from "@/components/AboutSection";
import LandingNav from "@/components/LandingNav";

export const dynamic = "force-dynamic";

export default async function AboutPage() {
  const datasets = await prisma.dataset.findMany({ where: { isActive: true }, select: { name: true, category: true, featureCount: true } });
  const evacuationCount = datasets.filter((dataset) => /evakuasi/i.test(`${dataset.name} ${dataset.category}`)).reduce((sum, dataset) => sum + dataset.featureCount, 0);
  const tourismCount = datasets.filter((dataset) => /wisata|dermaga|fasilitas/i.test(`${dataset.name} ${dataset.category}`)).reduce((sum, dataset) => sum + dataset.featureCount, 0);
  return <main className="landing-page about-page">
    <LandingNav />
    <header className="landing-nav fixed-landing-nav"><Link href="/" className="landing-brand"><img className="brand-itera" src="/logo/logo_itera.png" alt="Logo ITERA"/><img className="brand-petang" src="/logo/logo_kkn.png" alt="Logo PETANG"/><span>WebGIS <b>PETANG</b></span></Link><nav><Link href="/">Beranda</Link><Link href="/about">Tentang</Link><Link href="/profile">Profile Desa</Link><Link href="/contact">Kontak</Link></nav><Link href="/dashboard" className="landing-nav-cta">Buka WebGIS ↗</Link></header>
    <div className="about-page-spacer" />
    <AboutSection tourismCount={tourismCount} evacuationCount={evacuationCount}/>
    <section className="landing-cta"><div><span>AKSES LANGSUNG TANPA UNDUH</span><h2>Jelajahi Kontur Kedalaman & Koridor Maritim Sekarang</h2><p>Aktifkan layer peta interaktif dan temukan informasi spasial pesisir Desa Batu Menyan.</p></div><div className="cta-actions"><Link href="/dashboard">Buka Peta Interaktif</Link><Link href="/profile">Profil Desa</Link></div></section>
    <footer className="landing-footer"><div><strong><img src="/logo/logo_kkn.png" alt=""/> WebGIS PETANG</strong><p>Sistem Informasi Geografis Pesisir dan Kelautan Terpadu Desa Batu Menyan, Kecamatan Teluk Pandan, Kabupaten Pesawaran, Lampung.</p></div><div><b>Tautan Pintas</b><Link href="/">Beranda Portal</Link><Link href="/about">Tentang Sistem</Link><Link href="/profile">Profil Desa Batu Menyan</Link></div><div><b>Pusat Layanan</b><p>Kantor Pemerintah Desa Batu Menyan, Kec. Teluk Pandan, Kab. Pesawaran, Lampung 35450</p><a href="mailto:gis@batumenyan.desa.id">✉ gis@batumenyan.desa.id</a></div><small className="copyright">© 2025 Pemerintah Desa Batu Menyan · Teluk Pandan, Pesawaran.</small></footer>
  </main>;
}
