import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { SITE, TIPE_LABEL, distanceToItera, hasPrice, periodLabel, rupiah, whatsappLink, formatPhone } from "@/lib/site";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import PointMap from "@/components/site/PointMap";
import KostCard, { KOST_CARD_SELECT, toSiteKost } from "@/components/site/KostCard";

export const dynamic = "force-dynamic";

const TIPE_COLOR = { PUTRI: "#c2410c", PUTRA: "#1d4ed8", CAMPUR: "#0f766e" } as const;

function findKost(slug: string) {
  return prisma.kost.findFirst({
    where: { slug, status: "TERBIT", deletedAt: null },
    include: { foto: { orderBy: [{ isUtama: "desc" }, { sortOrder: "asc" }], select: { id: true, url: true, originalName: true } } },
  });
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const kost = await findKost(params.slug).catch(() => null);
  return kost ? { title: `${kost.nama} · WayKost`, description: `Kost ${TIPE_LABEL[kost.tipe].toLowerCase()} di ${kost.alamat}. ${hasPrice(kost.hargaMin) ? `Mulai ${rupiah(kost.hargaMin)} per ${periodLabel(kost.periodeSewa)}.` : "Info harga tanyakan ke pemilik atau operator."}` } : {};
}

export default async function KostDetail({ params }: { params: { slug: string } }) {
  const kost = await findKost(params.slug);
  if (!kost) notFound();

  const others = await prisma.kost.findMany({
    where: { status: "TERBIT", deletedAt: null, id: { not: kost.id } },
    orderBy: [{ tipe: kost.tipe === "PUTRA" ? "asc" : "desc" }, { createdAt: "desc" }],
    take: 3, select: KOST_CARD_SELECT,
  }).catch(() => []);

  const photos = kost.foto.filter((item) => item.url) as { id: string; url: string; originalName: string }[];
  const rooms = kost.kamarTersedia;
  const period = periodLabel(kost.periodeSewa);
  const showContact = kost.tampilkanKontak && kost.kontak;
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${kost.latitude},${kost.longitude}`;
  const routeUrl = `https://www.google.com/maps/dir/?api=1&destination=${kost.latitude},${kost.longitude}`;

  return (
    <main className="s s-has-mobile-cta">
      <SiteHeader active="kost" />

      <div className="s-rail s-detail">
        <nav className="s-crumb" aria-label="Lokasi halaman">
          <Link href="/">Beranda</Link><span aria-hidden="true">/</span>
          <Link href="/kost">Daftar kost</Link><span aria-hidden="true">/</span>
          <span>{kost.nama}</span>
        </nav>

        <div className={`s-gallery s-gallery-${Math.min(photos.length, 3)}`}>
          {photos.length ? photos.slice(0, 3).map((photo, index) => (
            <a key={photo.id} href={photo.url} target="_blank" rel="noreferrer" className="s-gallery-item">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.url} alt={`Foto ${index + 1} ${kost.nama}`} loading={index ? "lazy" : "eager"} />
              {index === 2 && photos.length > 3 && <span className="s-gallery-more">+{photos.length - 3} foto</span>}
            </a>
          )) : (
            <div className="s-gallery-empty"><span aria-hidden="true">{kost.nama.slice(0, 1)}</span><p>Foto belum tersedia</p></div>
          )}
        </div>

        <div className="s-detail-grid">
          <article className="s-detail-main">
            <span className={`s-tag-inline t-${kost.tipe.toLowerCase()}`}>Kost {TIPE_LABEL[kost.tipe].toLowerCase()}</span>
            <h1>{kost.nama}</h1>
            <p className="s-detail-addr">{kost.alamat}</p>

            <dl className="s-facts">
              <div><dt>Kamar kosong</dt><dd className={rooms && rooms > 0 ? "s-green" : rooms === 0 ? "s-red" : ""}>{rooms == null ? "–" : rooms > 0 ? rooms : "Penuh"}</dd></div>
              <div><dt>Total kamar</dt><dd>{kost.jumlahKamar ?? "–"}</dd></div>
              <div><dt>Jarak ke ITERA</dt><dd>{distanceToItera(kost.latitude, kost.longitude)}</dd></div>
              <div><dt>Sewa</dt><dd>Per {period}</dd></div>
            </dl>

            <section className="s-block">
              <h2>Fasilitas</h2>
              {kost.fasilitas.length ? (
                <ul className="s-fac-list">{kost.fasilitas.map((item) => <li key={item}>{item}</li>)}</ul>
              ) : <p className="s-muted">Fasilitas belum dicatat oleh operator.</p>}
            </section>

            <section className="s-block">
              <h2>Tentang kost ini</h2>
              <p className="s-prose">{kost.deskripsi || "Belum ada keterangan tambahan. Tanyakan peraturan kost (jam malam, tamu, listrik) langsung ke pemilik."}</p>
            </section>

            <section className="s-block">
              <h2>Lokasi</h2>
              <PointMap latitude={kost.latitude} longitude={kost.longitude} color={TIPE_COLOR[kost.tipe]} label={`Lokasi ${kost.nama}`} />
              <div className="s-loc-actions">
                <a href={routeUrl} target="_blank" rel="noreferrer" className="s-btn">Petunjuk arah</a>
                <a href={mapsUrl} target="_blank" rel="noreferrer" className="s-link">Buka di Google Maps ↗</a>
                <span className="s-muted">Koordinat {kost.latitude.toFixed(5)}, {kost.longitude.toFixed(5)}</span>
              </div>
            </section>
          </article>

          <aside className="s-detail-side">
            <div className="s-price-card">
              {hasPrice(kost.hargaMin) ? <>
                <p className="s-muted">Harga sewa mulai</p>
                <p className="s-price-big">{rupiah(kost.hargaMin)}<small>/{period}</small></p>
              </> : <>
                <p className="s-muted">Harga sewa</p>
                <p className="s-price-big s-price-none">Belum didata</p>
                <p className="s-muted">Tanyakan harga langsung ke pemilik atau operator dusun.</p>
              </>}
              {hasPrice(kost.hargaMin) && kost.hargaMax && kost.hargaMax > kost.hargaMin && <p className="s-muted">Hingga {rupiah(kost.hargaMax)} tergantung tipe kamar</p>}
              <p className={`s-room-status ${rooms && rooms > 0 ? "is-open" : rooms === 0 ? "is-full" : ""}`}>
                {rooms == null ? "Ketersediaan kamar belum dicatat" : rooms > 0 ? `Masih ada ${rooms} kamar kosong` : "Saat ini kamar penuh"}
              </p>

              {showContact ? (
                <div className="s-contact">
                  <p><b>{kost.namaPemilik || "Pemilik kost"}</b><br /><span className="s-muted">{formatPhone(kost.kontak!)}</span></p>
                  <a href={whatsappLink(kost.kontak!)} target="_blank" rel="noreferrer" className="s-btn s-btn-wa">Chat pemilik di WhatsApp</a>
                </div>
              ) : (
                <div className="s-contact">
                  <p className="s-muted">Pemilik belum menampilkan kontaknya. Operator dusun bisa membantu menghubungkan Anda.</p>
                  <a href={whatsappLink()} target="_blank" rel="noreferrer" className="s-btn s-btn-blue">Tanya operator dusun</a>
                </div>
              )}
              <p className="s-side-note">Selalu cek kamar secara langsung sebelum membayar uang sewa.</p>
            </div>
            <p className="s-report">Ada data yang salah? <Link href="/contact" className="s-link">Laporkan ke operator</Link></p>
          </aside>
        </div>
      </div>

      {/* Bar bawah khusus ponsel: harga + tombol hubungi selalu terlihat. */}
      <div className="s-mobile-cta">
        {hasPrice(kost.hargaMin) ? <p><b>{rupiah(kost.hargaMin)}</b><small>/{period}</small></p> : <p><b>Harga belum didata</b></p>}
        {showContact
          ? <a href={whatsappLink(kost.kontak!)} target="_blank" rel="noreferrer" className="s-btn s-btn-wa">Chat pemilik</a>
          : <a href={whatsappLink()} target="_blank" rel="noreferrer" className="s-btn s-btn-blue">Tanya operator</a>}
      </div>

      {others.length > 0 && (
        <section className="s-section s-section-alt">
          <div className="s-rail">
            <div className="s-section-head">
              <div><h2>Kost lain di {SITE.hamlet}</h2></div>
              <Link href="/kost" className="s-link">Lihat semua kost →</Link>
            </div>
            <ul className="s-cards">{others.map((item) => <li key={item.id}><KostCard kost={toSiteKost(item)} /></li>)}</ul>
          </div>
        </section>
      )}

      <SiteFooter />
    </main>
  );
}
