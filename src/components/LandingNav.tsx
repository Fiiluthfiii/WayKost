"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const links = [
  { href: "/", label: "Beranda" },
  { href: "/about", label: "Tentang" },
  { href: "/profile", label: "Profile Desa" },
  { href: "/contact", label: "Kontak" },
];

export default function LandingNav() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  return <header className={`landing-nav fixed-landing-nav dynamic-landing-nav${menuOpen ? " landing-nav-menu-open" : ""}`}>
    <Link href="/" className="landing-brand"><img className="brand-itera" src="/logo/logo_itera.png" alt="Logo ITERA"/><img className="brand-petang" src="/logo/logo_kkn.png" alt="Logo PETANG"/><span>WebGIS <b>PETANG</b></span></Link>
    <nav aria-label="Navigasi utama">{links.map((link) => <Link key={link.href} href={link.href} className={pathname === link.href ? "active" : ""} onClick={() => setMenuOpen(false)}>{link.label}</Link>)}<Link href="/dashboard" className="mobile-webgis-link" onClick={() => setMenuOpen(false)}>Buka WebGIS ↗</Link></nav>
    <Link href="/dashboard" className="landing-nav-cta">Buka WebGIS <span>↗</span></Link>
    <button type="button" className="landing-nav-menu-toggle" aria-label={menuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}><span aria-hidden="true">☰</span></button>
  </header>;
}
