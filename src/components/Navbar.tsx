import Link from "next/link";

export default function Navbar() {
  return (
    <header className="nav">
      <Link href="/" className="brand"><img src="/logo/logo_kkn.png" alt="Logo WebGIS PETANG" /> <span>WebGIS <b>PETANG</b></span></Link>
      <nav className="nav-links" aria-label="Navigasi utama">
        <Link href="/">Beranda</Link>
        <Link href="/#tentang">Tentang</Link>
        <Link href="/#profil">Profile Desa</Link>
        <Link href="/#kontak">Kontak</Link>
      </nav>
      <Link href="/dashboard" className="btn btn-dark">Buka WebGIS</Link>
    </header>
  );
}
