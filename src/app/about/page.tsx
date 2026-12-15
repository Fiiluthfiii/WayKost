import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { ITERA, SITE, whatsappLink } from "@/lib/site";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Tentang · WayKost" };

const FAQS = [
  {
    q: "Apakah memakai WayKost dipungut biaya?",
    a: "Tidak. Melihat data kost dan mendaftarkan kost ke WayKost gratis. Pencari kost menghubungi pemilik secara langsung, tanpa perantara.",
  },
  {
    q: "Apakah jumlah kamar kosong selalu tepat?",
    a: "Jumlah kamar kosong diperbarui oleh operator dusun berdasarkan informasi dari pemilik. Karena bisa berubah sewaktu-waktu, pastikan lagi ke pemilik sebelum datang atau membayar.",
  },
  {
    q: "Bagaimana cara mendaftarkan kost saya?",
    a: `Hubungi operator ${SITE.hamlet} lewat WhatsApp atau formulir kontak. Siapkan nama kost, alamat, jumlah kamar, harga sewa, dan foto bangunan. Operator akan mendata dan mengecek lokasinya.`,
  },
  {
    q: "Ada data yang salah atau masalah di lingkungan kost. Lapor ke mana?",
    a: `Kirim pesan lewat halaman Kontak atau WhatsApp ${SITE.whatsappDisplay}. Sebutkan nama kost, alamat, dan apa yang perlu diperbaiki. Laporan akan diteruskan ke pengurus RT dan Kepala ${SITE.hamlet}.`,
  },
];

function averageDistanceKm(rows: { latitude: number; longitude: number }[]) {
  if (!rows.length) return null;
  const rad = (v: number) => (v * Math.PI) / 180;
  const sum = rows.reduce((total, { latitude, longitude }) => {
    const a = Math.sin(rad(latitude - ITERA.latitude) / 2) ** 2 + Math.cos(rad(ITERA.latitude)) * Math.cos(rad(latitude)) * Math.sin(rad(longitude - ITERA.longitude) / 2) ** 2;
    return total + 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }, 0);
  return sum / rows.length;
}

export default async function AboutPage() {
  const published = { status: "TERBIT" as const, deletedAt: null };
  let total = 0, rooms = 0, empty = 0, distance: number | null = null;
  try {
    const [count, sums, coords] = await Promise.all([
      prisma.kost.count({ where: published }),
      prisma.kost.aggregate({ where: published, _sum: { jumlahKamar: true, kamarTersedia: true } }),
      prisma.kost.findMany({ where: published, select: { latitude: true, longitude: true } }),
    ]);
    total = count; rooms = sums._sum.jumlahKamar ?? 0; empty = sums._sum.kamarTersedia ?? 0; distance = averageDistanceKm(coords);
  } catch { /* angka tetap 0 bila database tidak tersedia */ }

  return (
    <main className="s">
      <SiteHeader active="about" />

      <section className="s-pagehead s-pagehead-lg">
        <div className="s-rail">
          <nav className="s-crumb" aria-label="Lokasi halaman"><Link href="/">Beranda</Link><span aria-hidden="true">/</span><span>Tentang</span></nav>
          <h1>Satu sumber data kost untuk warga {SITE.hamlet}.</h1>
          <p className="s-lead">
            WayKost adalah direktori dan peta kost di {SITE.hamlet}, {SITE.village}, {SITE.district}.
            Dikelola bersama operator dusun supaya pencari kost, pemilik, dan pengurus lingkungan melihat data yang sama.
          </p>
        </div>
      </section>

      <section className="s-section">
        <div className="s-rail s-about-grid">
          <div className="s-prose-block">
            <h2>Kenapa WayKost dibuat</h2>
            <p>
              Letak {SITE.hamlet} yang dekat dengan kampus Institut Teknologi Sumatera (ITERA) membuat jumlah rumah kost
              terus bertambah. Pendatang baru, kebanyakan mahasiswa, sering kesulitan mencari tahu kost mana yang masih punya
              kamar, berapa harganya, dan di mana letak pastinya.
            </p>
            <p>
              Di sisi lain, pengurus dusun dan RT perlu tahu ada berapa kost dan penghuni pendatang di wilayahnya, untuk
              keperluan ketertiban dan keamanan lingkungan. Sebelumnya data ini tersebar di catatan masing-masing.
            </p>
            <p>WayKost mengumpulkan data tersebut di satu tempat, lengkap dengan titik lokasinya di peta, dan membukanya untuk umum.</p>
          </div>
          <dl className="s-about-figures" aria-label="Angka saat ini">
            <div><dt>Kost terdata</dt><dd>{total.toLocaleString("id-ID")}</dd></div>
            <div><dt>Total kamar tercatat</dt><dd>{rooms.toLocaleString("id-ID")}</dd></div>
            <div><dt>Kamar kosong saat ini</dt><dd className="s-green">{empty.toLocaleString("id-ID")}</dd></div>
            <div><dt>Rata-rata jarak ke ITERA</dt><dd>{distance == null ? "–" : `${distance.toFixed(1).replace(".", ",")} km`}</dd></div>
          </dl>
        </div>
      </section>

      <section className="s-section s-section-alt">
        <div className="s-rail">
          <div className="s-section-head"><div><h2>Untuk siapa WayKost?</h2></div></div>
          <div className="s-audience">
            <article>
              <h3>Pencari kost</h3>
              <p>Bandingkan harga, tipe kost (putra, putri, campur), fasilitas, dan kamar kosong. Lihat letaknya di peta dan hubungi pemilik langsung.</p>
              <Link href="/kost" className="s-link">Lihat daftar kost →</Link>
            </article>
            <article>
              <h3>Pemilik kost</h3>
              <p>Kost Anda tampil di direktori resmi desa sehingga lebih mudah ditemukan. Pendaftaran gratis dan dibantu operator dusun.</p>
              <a href={whatsappLink()} target="_blank" rel="noreferrer" className="s-link">Hubungi operator →</a>
            </article>
            <article>
              <h3>Pengurus dusun &amp; RT</h3>
              <p>Data kost dan titik lokasinya membantu pendataan warga pendatang serta menjaga ketertiban lingkungan.</p>
              <Link href="/peta" className="s-link">Buka peta kost →</Link>
            </article>
          </div>
        </div>
      </section>

      <section className="s-section">
        <div className="s-rail">
          <div className="s-section-head">
            <div>
              <h2>Bagaimana kost didata</h2>
              <p>Kost yang tampil di WayKost sudah dicatat dan dicek oleh operator dusun.</p>
            </div>
          </div>
          <ol className="s-steps">
            <li><h3>Pemilik menghubungi operator</h3><p>Pemilik menyampaikan data kost: nama, alamat, jumlah kamar, harga, fasilitas, dan foto bangunan.</p></li>
            <li><h3>Dicek bersama pengurus RT</h3><p>Operator mencatat data, menandai titik lokasinya di peta, dan memastikannya bersama pengurus RT setempat.</p></li>
            <li><h3>Diterbitkan dan diperbarui</h3><p>Setelah sesuai, kost tampil untuk umum. Harga dan kamar kosong diperbarui bila ada perubahan dari pemilik.</p></li>
          </ol>
        </div>
      </section>

      <section className="s-section s-section-alt">
        <div className="s-rail s-about-grid">
          <div>
            <h2 className="s-h2">Pertanyaan yang sering diajukan</h2>
            <div className="s-faq">
              {FAQS.map((item, index) => (
                <details key={item.q} open={index === 0}>
                  <summary>{item.q}</summary>
                  <p>{item.a}</p>
                </details>
              ))}
            </div>
          </div>
          <aside className="s-contact-card" aria-labelledby="kontak-title">
            <h2 id="kontak-title">Kontak operator</h2>
            <dl>
              <div><dt>Alamat</dt><dd>{SITE.officeAddress}</dd></div>
              <div><dt>Jam layanan</dt><dd>{SITE.officeHours}</dd></div>
              <div><dt>WhatsApp</dt><dd>{SITE.whatsappDisplay}</dd></div>
              <div><dt>Email</dt><dd><a href={`mailto:${SITE.email}`} className="s-link">{SITE.email}</a></dd></div>
            </dl>
            <a href={whatsappLink()} target="_blank" rel="noreferrer" className="s-btn s-btn-wa">Chat di WhatsApp</a>
            <Link href="/contact" className="s-btn s-btn-ghost">Kirim pesan lewat formulir</Link>
          </aside>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
