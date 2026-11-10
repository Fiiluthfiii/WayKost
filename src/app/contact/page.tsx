import Link from "next/link";
import ContactSection from "@/components/ContactSection";
import ContactMap from "@/components/ContactMap";
import LandingNav from "@/components/LandingNav";

export const dynamic = "force-dynamic";

export default function ContactPage() {
  return <main className="landing-page contact-standalone">
    <LandingNav />
    <header className="landing-nav fixed-landing-nav"><Link href="/" className="landing-brand"><img className="brand-itera" src="/logo/logo_itera.png" alt="Logo ITERA" /><img className="brand-petang" src="/logo/logo_kkn.png" alt="Logo PETANG" /><span>WebGIS <b>PETANG</b></span></Link><nav><Link href="/">Beranda</Link><Link href="/about">Tentang</Link><Link href="/profile">Profile Desa</Link><Link href="/contact">Kontak</Link></nav><Link href="/dashboard" className="landing-nav-cta">Buka WebGIS <span>↗</span></Link></header>
    <ContactSection /><ContactMap />
    <footer className="landing-footer"><div><strong><img src="/logo/logo_kkn.png" alt=""/> WebGIS PETANG</strong><p>Sistem Informasi Geografis Pesisir dan Kelautan Terpadu Desa Batu Menyan, Kecamatan Teluk Pandan, Kabupaten Pesawaran, Lampung.</p></div><div><b>Tautan Pintas</b><Link href="/">Beranda Portal</Link><Link href="/about">Tentang Sistem</Link><Link href="/profile">Profil Desa Batu Menyan</Link></div><div><b>Pusat Layanan</b><p>Kantor Pemerintah Desa Batu Menyan, Kec. Teluk Pandan, Kab. Pesawaran, Lampung 35450</p><a href="mailto:gis@batumenyan.desa.id">✉ gis@batumenyan.desa.id</a></div><small className="copyright">© 2025 Pemerintah Desa Batu Menyan · Teluk Pandan, Pesawaran. Hak cipta dilindungi undang-undang.</small></footer>
  </main>;
}
