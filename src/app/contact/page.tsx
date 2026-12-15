import type { Metadata } from "next";
import Link from "next/link";
import { SITE, whatsappLink } from "@/lib/site";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import ContactSection from "@/components/ContactSection";

export const metadata: Metadata = { title: "Kontak · WayKost" };

export default function ContactPage() {
  return (
    <main className="s">
      <SiteHeader active="contact" />

      <section className="s-pagehead">
        <div className="s-rail">
          <nav className="s-crumb" aria-label="Lokasi halaman"><Link href="/">Beranda</Link><span aria-hidden="true">/</span><span>Kontak</span></nav>
          <h1>Hubungi operator {SITE.hamlet}</h1>
          <p>Untuk mendaftarkan kost, memperbaiki data yang salah, atau bertanya soal kost di {SITE.hamlet}.</p>
        </div>
      </section>

      <div className="s-rail s-contact-layout">
        <ContactSection />

        <aside className="s-contact-side">
          <div className="s-contact-card s-contact-quick">
            <h2>Paling cepat lewat WhatsApp</h2>
            <p>Pesan WhatsApp biasanya dibalas pada jam layanan.</p>
            <a href={whatsappLink()} target="_blank" rel="noreferrer" className="s-btn s-btn-wa">Chat {SITE.whatsappDisplay}</a>
          </div>
          <div className="s-contact-card">
            <dl>
              <div><dt>Kantor</dt><dd>{SITE.officeAddress}</dd></div>
              <div><dt>Jam layanan</dt><dd>{SITE.officeHours}</dd></div>
              <div><dt>Email</dt><dd><a href={`mailto:${SITE.email}`} className="s-link">{SITE.email}</a></dd></div>
            </dl>
          </div>
          <p className="s-muted s-contact-more">Punya pertanyaan umum? Lihat <Link href="/about" className="s-link">tanya-jawab di halaman Tentang</Link>.</p>
        </aside>
      </div>

      <SiteFooter />
    </main>
  );
}
