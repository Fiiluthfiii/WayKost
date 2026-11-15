import Link from "next/link";

export default function WayKostHeader({ active }: { active?: "home" | "kost" | "map" | "about" }) {
  return <header className="wk-header"><Link href="/" className="wk-logo"><span className="wk-logo-mark">WK</span><span>Way<span>Kost</span><small>Way Huwi · Dusun 7</small></span></Link><nav><Link className={active === "home" ? "active" : ""} href="/">Beranda</Link><Link className={active === "kost" ? "active" : ""} href="/kost">Cari Kost</Link><Link className={active === "map" ? "active" : ""} href="/peta">Peta Interaktif</Link><Link className={active === "about" ? "active" : ""} href="/about">Tentang Dusun 7</Link></nav><Link href="/admin/login" className="wk-admin-link">Masuk Admin <span>↗</span></Link></header>;
}
