import Link from "next/link";
import { prisma } from "@/lib/prisma";
import AboutSection, { type AboutDepthProfile } from "@/components/AboutSection";
import LandingNav from "@/components/LandingNav";

export const dynamic = "force-dynamic";

type AboutWindrose = { month: number; svgContent: string; dominantDirection: string; dominantFrequency: string; calm: string; season: string; waveHeight: string; period: string };

function cleanWindroseSvg(svg: string) {
  return svg.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/\son[a-z]+\s*=\s*(['"]).*?\1/gi, "").replace(/javascript:/gi, "");
}

function getDepthProfile(value: unknown): AboutDepthProfile | null {
  const root = value && typeof value === "object" ? value as { features?: unknown[] } : {};
  const features = Array.isArray(root.features) ? root.features : [];
  const values = features.flatMap((feature) => {
    const properties = feature && typeof feature === "object" && "properties" in feature
      ? (feature as { properties?: unknown }).properties : null;
    if (!properties || typeof properties !== "object") return [];
    const props = properties as Record<string, unknown>;
    return ["depth_min", "depth_max", "depth", "depth_m", "kedalaman", "kedalaman_m"]
      .map((key) => Number(props[key]))
      .filter((number) => Number.isFinite(number));
  });
  if (!values.length) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(max - min, 0);
  const marks = [min, min + span * 0.2, min + span * 0.4, min + span * 0.7, max];
  return { min, max, marks, contours: features.length };
}

export default async function AboutPage() {
  const datasets = await prisma.dataset.findMany({ where: { isActive: true }, select: { name: true, category: true, featureCount: true, geojson: true } });
  const bathymetry = datasets.find((dataset) => /batimetri|kedalaman/i.test(`${dataset.name} ${dataset.category}`));
  const depthProfile = bathymetry ? getDepthProfile(bathymetry.geojson) : null;
  const currentMonth = new Date().getMonth() + 1;
  const windroseRow = (await prisma.$queryRaw<Array<AboutWindrose>>`SELECT "month", "svgContent", "dominantDirection", "dominantFrequency", "calm", "season", "waveHeight", "period" FROM "Windrose" WHERE "month" = ${currentMonth} LIMIT 1`)[0] ?? null;
  const windrose = windroseRow ? { ...windroseRow, svgContent: cleanWindroseSvg(windroseRow.svgContent) } : null;
  const evacuationCount = datasets.filter((dataset) => /evakuasi/i.test(`${dataset.name} ${dataset.category}`)).reduce((sum, dataset) => sum + dataset.featureCount, 0);
  const tourismCount = datasets.filter((dataset) => /wisata|dermaga|fasilitas/i.test(`${dataset.name} ${dataset.category}`)).reduce((sum, dataset) => sum + dataset.featureCount, 0);
  return <main className="landing-page about-page">
    <LandingNav />
    <header className="landing-nav fixed-landing-nav"><Link href="/" className="landing-brand"><img className="brand-itera" src="/logo/logo_itera.png" alt="Logo ITERA"/><img className="brand-petang" src="/logo/logo_kkn.png" alt="Logo PETANG"/><span>WebGIS <b>PETANG</b></span></Link><nav><Link href="/">Beranda</Link><Link href="/about">Tentang</Link><Link href="/profile">Profile Desa</Link><Link href="/contact">Kontak</Link></nav><Link href="/dashboard" className="landing-nav-cta">Buka WebGIS ↗</Link></header>
    <div className="about-page-spacer" />
    <AboutSection depthProfile={depthProfile} windrose={windrose}/>
    <section className="landing-cta"><div><span>AKSES LANGSUNG TANPA UNDUH</span><h2>Jelajahi Kontur Kedalaman & Koridor Maritim Sekarang</h2><p>Aktifkan layer peta interaktif dan temukan informasi spasial pesisir Desa Batu Menyan.</p></div><div className="cta-actions"><Link href="/dashboard">Buka Peta Interaktif</Link><Link href="/profile">Profil Desa</Link></div></section>
    <footer className="landing-footer"><div><strong><img src="/logo/logo_kkn.png" alt=""/> WebGIS PETANG</strong><p>Sistem Informasi Geografis Pesisir dan Kelautan Terpadu Desa Batu Menyan, Kecamatan Teluk Pandan, Kabupaten Pesawaran, Lampung.</p></div><div><b>Tautan Pintas</b><Link href="/">Beranda Portal</Link><Link href="/about">Tentang Sistem</Link><Link href="/profile">Profil Desa Batu Menyan</Link></div><div><b>Pusat Layanan</b><p>Kantor Pemerintah Desa Batu Menyan, Kec. Teluk Pandan, Kab. Pesawaran, Lampung 35450</p><a href="mailto:gis@batumenyan.desa.id">✉ gis@batumenyan.desa.id</a></div><small className="copyright">© 2025 Pemerintah Desa Batu Menyan · Teluk Pandan, Pesawaran.</small></footer>
  </main>;
}
