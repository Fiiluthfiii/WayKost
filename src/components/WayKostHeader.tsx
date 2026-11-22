import Link from "next/link";

export default function WayKostHeader({ active }: { active?: "home" | "kost" | "map" | "about" }) {
  return (
    <header className="wk-header">
      <Link href="/" className="wk-logo">
        <span className="wk-logo-mark">WK</span>
        <span className="wk-logo-name">Kost Way Huwi<small>Dusun 7, Lampung Selatan</small></span>
      </Link>
      <nav>
        <Link className={active === "home" ? "active" : ""} href="/">Beranda</Link>
        <Link className={active === "kost" ? "active" : ""} href="/kost">Daftar Kost</Link>
        <Link className={active === "map" ? "active" : ""} href="/peta">Peta Kost</Link>
        <Link className={active === "about" ? "active" : ""} href="/about">Tentang</Link>
      </nav>
      <div className="wk-header-actions">
        <Link href="/admin/login" className="wk-admin-link">Masuk Admin</Link>
      </div>
    </header>
  );
}
