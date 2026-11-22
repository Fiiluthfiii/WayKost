import Link from "next/link";
import WayKostHeader from "@/components/WayKostHeader";
import KostInteractiveMap from "@/components/KostInteractiveMap";

export default function PetaPage() {
  return <main className="wk-page wk-map-page">
    <WayKostHeader active="map" />
    <section className="wk-map-heading">
      <div className="wk-map-heading-copy">
        <h1>Peta Persebaran Kost</h1>
        <p>Sistem Informasi Geografis Hunian Mahasiswa &amp; Warga</p>
      </div>
      <div className="wk-map-heading-side">
        <span className="wk-map-badge"><i />Dusun 7, Way Huwi</span>
        <Link href="/kost" className="wk-map-cta">Lihat Daftar Kost →</Link>
      </div>
    </section>
    <KostInteractiveMap />
    <section className="wk-map-note">
      <span aria-hidden="true">⌖</span>
      <div>
        <b>Tentang data peta</b>
        <p>Titik kost ditampilkan berdasarkan data yang telah diverifikasi oleh RT/RW dan perangkat Dusun 7. Data publik tidak menampilkan informasi pribadi pemilik tanpa persetujuan.</p>
      </div>
      <Link href="/about">Pelajari profil Dusun 7 →</Link>
    </section>
  </main>;
}
