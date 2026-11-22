import Link from "next/link";

export default function WayKostFooter() {
  return (
    <footer className="wk-footer">
      <div className="wk-footer-main">
        <div>
          <Link href="/" className="wk-logo">
            <span className="wk-logo-mark">WK</span>
            <span className="wk-logo-name">Kost Way Huwi<small>Dusun 7, Lampung Selatan</small></span>
          </Link>
          <p className="wk-footer-intro">Sistem Informasi Geografis dan Direktori Pemetaan Hunian Indekos Dusun 7, Desa Way Huwi, Kecamatan Jati Agung, Kabupaten Lampung Selatan. Membantu mahasiswa dan pendatang menemukan hunian terdekat dan terverifikasi.</p>
          <span className="wk-footer-badge">Mitra Resmi Pemerintah Desa Way Huwi</span>
        </div>
        <div>
          <h4>Navigasi Cepat</h4>
          <nav className="wk-footer-nav">
            <Link href="/">Beranda</Link>
            <Link href="/kost">Katalog Indekos</Link>
            <Link href="/peta">Peta Geografis (GIS)</Link>
            <Link href="/about">Profil Wilayah Dusun 7</Link>
          </nav>
        </div>
        <div>
          <h4>Kontak &amp; Layanan</h4>
          <div className="wk-footer-contact">
            <p>Balai Desa Way Huwi, Jl. Terusan Ryacudu, Kec. Jati Agung, Lampung Selatan 35365</p>
            <p>Email: dusun7.wayhuwi@gmail.com</p>
            <p>WhatsApp Layanan: +62 821-7890-0007</p>
          </div>
        </div>
      </div>
      <div className="wk-footer-bottom">
        <span>© 2025 Pemerintah Desa Way Huwi, Lampung Selatan. Seluruh hak cipta dilindungi.</span>
        <span>SIG Direktori Indekos Berbasis Komunitas Terbuka</span>
      </div>
    </footer>
  );
}
