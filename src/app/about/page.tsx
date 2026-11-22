import Link from "next/link";
import type { ReactNode } from "react";
import WayKostHeader from "@/components/WayKostHeader";
import WayKostFooter from "@/components/WayKostFooter";

const pillars = [
  { no: "01", title: "Digitalisasi Pendataan Terpusat", body: "Transformasi buku register konvensional menjadi basis data relasional daring yang menyimpan profil kepemilikan, jumlah kamar aktif, tarif resmi, fasilitas baku, dan legalitas izin hunian.", tag: "Registrasi Terverifikasi", icon: "list" },
  { no: "02", title: "Pemetaan Spasial & Titik Koordinat", body: "Integrasi Geographic Information System (GIS) dengan titik koordinat presisi tinggi berbasis survei lapangan, memudahkan navigasi jalan pintas mahasiswa dan rute evakuasi darurat desa.", tag: "Akurasi GPS Lingkungan", icon: "pin" },
  { no: "03", title: "Kemudahan Akses Pencari Kost", body: "Menghilangkan perantara liar dan informasi fiktif. Mahasiswa baru dapat menyaring tipe hunian (putra, putri, campur), kapasitas, ketersediaan kamar riil, serta kontak langsung pemilik resmi.", tag: "Tanpa Biaya Perantara", icon: "search" },
  { no: "04", title: "Kolaborasi Pengurus Lingkungan", body: "Mekanisme sinergi dua arah dengan Kadus 7, ketua RT setempat, dan Bhabinkamtibmas guna monitoring keamanan malam, pendataan warga non-permanen, dan pengelolaan kebersihan komunal.", tag: "Harmonisasi Warga", icon: "people" },
] as const;

const steps = [
  { no: "01", title: "Pengajuan Induk Semang", body: "Pemilik mendaftarkan dokumen properti, data diri penanggung jawab, kuota kamar, serta kesediaan patuh jam malam." },
  { no: "02", title: "Verifikasi Ketua RT", body: "Pengecekan fisik ke lokasi hunian oleh pengurus RT terkait kelayakan lingkungan, saluran air, dan tata parkir kendaraan." },
  { no: "03", title: "Validasi Kepala Dusun 7", body: "Penetapan koordinat titik SIG spasial dan pencatatan dalam buku induk data warga tinggal sementara Dusun 7." },
  { no: "04", title: "Publikasi & Audit Tiap Semester", body: "Pemberian lencana resmi dan audit berkala tiap permulaan tahun akademik baru demi pembaruan data keterisian kamar." },
] as const;

const faqs = [
  { q: "Apakah seluruh data ketersediaan kamar kost selalu diperbarui?", a: "Ketersediaan kamar diperbarui oleh pemilik hunian dan diverifikasi ulang oleh pengurus RT pada audit tiap semester. Untuk kepastian sebelum menyewa, konfirmasi langsung kepada pemilik melalui kanal WhatsApp yang tercantum pada halaman kost." },
  { q: "Bagaimana prosedur mendaftarkan indekos baru ke dalam sistem SIG?", a: "Pemilik rumah kost dapat mengajukan pendaftaran secara daring melalui tombol 'Masuk Admin' > Pengajuan Mitra Baru, atau datang langsung ke Balai Pertemuan RT masing-masing di Dusun 7 dengan membawa salinan KTP pemilik, bukti penguasaan tanah/bangunan, dan denah kamar. Survei penandaan GPS akan dijadwalkan maksimal 3 hari kerja setelah berkas lengkap." },
  { q: "Apakah platform ini memungut biaya komisi dari calon penyewa?", a: "Tidak. WayKost tidak memungut biaya komisi dari calon penyewa; mahasiswa menghubungi pemilik resmi secara langsung tanpa perantara." },
  { q: "Bagaimana langkah pelaporan jika ada ketidaksesuaian data atau masalah ketertiban?", a: "Laporkan melalui WhatsApp Tim SIG di +62 821-7890-0007 atau email dusun7.wayhuwi@gmail.com dengan menyertakan nama kost, alamat, dan uraian temuan. Laporan diteruskan ke pengurus RT dan Kepala Dusun 7 untuk ditindaklanjuti." },
] as const;

export default function AboutPage() {
  return <main className="wk-page"><WayKostHeader active="about"/>

    <section className="wk-about-hero">
      <div className="wk-about-rail wk-about-hero-grid">
        <div>
          <div className="wk-about-badge"><i aria-hidden="true"/> INISIATIF WILAYAH CERDAS • DUSUN 7 WAY HUWI</div>
          <h1>Tentang Kost Way Huwi</h1>
          <p>Inisiatif Pendataan dan Sistem Informasi Geografis (SIG) Kost di Dusun 7, Desa Way Huwi, Kecamatan Jati Agung, Kabupaten Lampung Selatan. Mewujudkan transparansi hunian, ketertiban lingkungan, dan kepastian akses bagi seluruh civitas akademika dan masyarakat luas.</p>
        </div>
        <div className="wk-about-chips">
          <span className="wk-about-chip"><Icon name="check"/> Status Basis Data: Terverifikasi 2025</span>
          <span className="wk-about-chip muted"><Icon name="pin"/> Kawasan Penyangga ITERA</span>
        </div>
      </div>
    </section>

    <section className="wk-about-context">
      <div className="wk-about-rail wk-about-context-grid">
        <div>
          <div className="wk-about-label">LATAR BELAKANG &amp; URGENSI</div>
          <h2>Akselerasi Pertumbuhan Mahasiswa &amp; Kebutuhan Tata Kelola Spasial Terpadu</h2>
          <p>Kedekatan geografis Dusun 7, Desa Way Huwi dengan kampus Institut Teknologi Sumatera (ITERA) dan simpul Jalan Tol Trans Sumatera memicu lonjakan pembangunan rumah sewa serta pemondokan mahasiswa dalam lima tahun terakhir. Dinamika ini menghadirkan peluang ekonomi lokal yang masif sekaligus tantangan tata pamong yang memerlukan respons terukur.</p>
          <p>Ketiadaan sistem pemetaan digital sebelumnya kerap menimbulkan kendala ganda: pencari indekos kesulitan memverifikasi keamanan serta legalitas hunian, sementara aparatur Dusun 7 dan RT menghadapi keterbatasan dalam validasi kependudukan sementara, pemungutan retribusi tertib, dan mitigasi kedaruratan lingkungan.</p>
          <div className="wk-about-stats">
            <article><strong>120+</strong><span>Rumah Kost &amp; Paviliun Terpetakan</span></article>
            <article><strong>±1.4 km</strong><span>Jarak Rerata ke Kampus ITERA</span></article>
            <article><strong>100%</strong><span>Validasi Lapangan Pengurus RT</span></article>
          </div>
        </div>
        <div className="wk-about-visual">
          {/* ponytail: gradient card stands in for the Figma koridor photo; swap in a real photo at public/about/koridor.jpg when available. */}
          <div className="wk-about-photo" role="img" aria-label="Ilustrasi koridor hunian mahasiswa Dusun 7">
            <div><b>Koridor Hunian Mahasiswa Dusun 7</b><small>Jalan Ryacudu – Akses Utama Pendidikan Way Huwi</small></div>
          </div>
          <article className="wk-about-principle">
            <span className="wk-about-principle-icon" aria-hidden="true"><Icon name="shield"/></span>
            <div>
              <h3>Asas Ketertiban Sipil</h3>
              <p>Platform ini menjadi instrumen keterbukaan publik yang menyelaraskan hak kenyamanan mahasiswa dengan kewajiban lapor tamu bagi induk semang sesuai Peraturan Desa Way Huwi.</p>
            </div>
          </article>
        </div>
      </div>
    </section>

    <section className="wk-about-focus">
      <div className="wk-about-rail">
        <div className="wk-about-focus-head">
          <div className="wk-about-label">FOKUS &amp; VISI STRATEGIS</div>
          <h2>4 Pilar Utama Platform Kost Way Huwi</h2>
          <p>Dirancang untuk memberikan dampak riil jangka panjang bagi pemilik properti, calon penghuni, dan pamong desa.</p>
        </div>
        <div className="wk-about-pillars">
          {pillars.map((p) => <article key={p.no} className="wk-about-pillar">
            <span className="wk-about-pillar-icon" aria-hidden="true"><Icon name={p.icon}/></span>
            <div className="wk-about-pillar-copy">
              <small>PILAR {p.no}</small>
              <h3>{p.title}</h3>
            </div>
            <p>{p.body}</p>
            <div className="wk-about-pillar-foot">{p.tag} <span aria-hidden="true">→</span></div>
          </article>)}
        </div>
      </div>
    </section>

    <section className="wk-about-partner">
      <div className="wk-about-rail">
        <div className="wk-about-partner-card">
          <div className="wk-about-partner-head">
            <div className="wk-about-partner-id">
              <span className="wk-about-partner-icon" aria-hidden="true"><Icon name="building"/></span>
              <div>
                <small>KEMITRAAN RESMI WILAYAH</small>
                <h3>Pemerintah Desa Way Huwi • Dusun 7</h3>
                <p>Kecamatan Jati Agung, Kabupaten Lampung Selatan</p>
              </div>
            </div>
            <span className="wk-about-partner-badge"><i aria-hidden="true"/> SK Sinergi Pelayanan Digital</span>
          </div>
          <div className="wk-about-partner-body">
            <h4>Alur Pelaporan, Pendataan, &amp; Validasi Berkala</h4>
            <p>Tiap listing indekos yang terpublikasi melalui sistem melewati 4 tahap validasi institusional berjenjang untuk mencegah klaim liar dan menjamin rasa aman penghuni:</p>
            <ol className="wk-about-steps">
              {steps.map((s) => <li key={s.no}>
                <small>LANGKAH {s.no}</small>
                <b>{s.title}</b>
                <p>{s.body}</p>
              </li>)}
            </ol>
          </div>
        </div>
      </div>
    </section>

    <section id="kontak" className="wk-about-support">
      <div className="wk-about-rail wk-about-support-grid">
        <div>
          <div className="wk-about-label">PUSAT BANTUAN &amp; KOMUNIKASI</div>
          <h2>Kontak Resmi Pengelola SIG</h2>
          <p className="wk-about-support-copy">Hubungi posko pelayanan informasi atau kunjungi kantor pemerintahan desa untuk konsultasi pendataan dan aduan ketertiban lingkungan.</p>
          <div className="wk-about-cards">
            <article className="wk-about-contact-card">
              <span className="wk-about-contact-icon" aria-hidden="true"><Icon name="pin"/></span>
              <div><h3>Alamat Kantor Desa</h3><p>Jl. Airan Raya, Desa Way Huwi, Kec. Jati Agung, Kab. Lampung Selatan, Provinsi Lampung 35365</p></div>
            </article>
            <article className="wk-about-contact-card">
              <span className="wk-about-contact-icon" aria-hidden="true"><Icon name="clock"/></span>
              <div><h3>Jam Operasional Layanan</h3><p>Senin – Jumat: 08.00 – 15.30 WIB</p><small>Layanan daring via pesan tetap responsif 24 jam untuk laporan mendesak</small></div>
            </article>
            <article className="wk-about-contact-card">
              <span className="wk-about-contact-icon" aria-hidden="true"><Icon name="mail"/></span>
              <div><h3>Email Pengelola Data</h3><a href="mailto:dusun7.wayhuwi@gmail.com">dusun7.wayhuwi@gmail.com</a></div>
            </article>
            <article className="wk-about-contact-card">
              <span className="wk-about-contact-icon" aria-hidden="true"><Icon name="phone"/></span>
              <div>
                <h3>Narahubung WhatsApp Tim SIG</h3>
                <p>+62 821-7890-0007 (Admin Teknis Dusun 7)</p>
                <a className="wk-about-inline-link" href="https://wa.me/6282178900007">Kirim Pesan Langsung <span aria-hidden="true">→</span></a>
              </div>
            </article>
          </div>
        </div>

        <div className="wk-about-faq">
          <div className="wk-about-label">TANYA JAWAB POPULER</div>
          <h2>Pertanyaan Seputar Direktori &amp; Pendataan</h2>
          <p className="wk-about-support-copy">Informasi penting bagi calon penyewa, mahasiswa baru ITERA, dan pengelola hunian indekos Dusun 7.</p>
          <div className="wk-about-faq-list">
            {faqs.map((f, i) => <details key={f.q} open={i === 0}>
              <summary><h3>{f.q}</h3><span className="wk-about-faq-mark" aria-hidden="true"/></summary>
              <p>{f.a}</p>
            </details>)}
          </div>
          <div className="wk-about-cta">
            <div className="wk-about-cta-copy">
              <span aria-hidden="true"><Icon name="home"/></span>
              <div><h3>Punya Hunian Kost di Dusun 7?</h3><p>Daftarkan bangunan Anda agar terverifikasi dan mudah ditemukan calon penghuni.</p></div>
            </div>
            <Link href="/admin/login">Registrasi Kost</Link>
          </div>
        </div>
      </div>
    </section>

<WayKostFooter/>
  </main>;
}

type IconName = "check" | "pin" | "shield" | "clock" | "mail" | "phone" | "building" | "list" | "search" | "people" | "home";
const iconPaths: Record<IconName, ReactNode> = {
  check: <path d="M5 12l5 5L20 7"/>,
  pin: <><path d="M12 21s7-6.3 7-12a7 7 0 1 0-14 0c0 5.7 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/></>,
  shield: <><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><path d="M9 12l2 2 4-4"/></>,
  clock: <><circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 6l9 7 9-7"/></>,
  phone: <><path d="M5 4h4l2 5-3 2a12 12 0 0 0 5 5l2-3 5 2v4a1 1 0 0 1-1 1A17 17 0 0 1 4 5a1 1 0 0 1 1-1z"/></>,
  building: <><path d="M4 21V5l8-2 8 2v16"/><path d="M4 21h16"/><path d="M8 8h2M14 8h2M8 12h2M14 12h2M8 16h2M14 16h2"/></>,
  list: <><path d="M5 6h14M5 12h14M5 18h9"/><path d="M19 16l2 2-2 2"/></>,
  search: <><circle cx="11" cy="11" r="6"/><path d="M16 16l5 5"/></>,
  people: <><circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M15 20a5 5 0 0 1 6-4.6"/></>,
  home: <><path d="M4 10l8-7 8 7v10h-5v-6H9v6H4z"/></>,
};
function Icon({ name }: { name: IconName }) { return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{iconPaths[name]}</svg>; }
