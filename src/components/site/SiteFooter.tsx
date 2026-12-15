import Link from "next/link";
import { SITE, whatsappLink } from "@/lib/site";

export default function SiteFooter() {
  return (
    <footer className="s-footer">
      <div className="s-rail s-footer-grid">
        <div>
          <p className="s-footer-brand">{SITE.name}</p>
          <p>Direktori dan peta kost {SITE.hamlet}, {SITE.village}, {SITE.district}.</p>
        </div>
        <div>
          <h3>Halaman</h3>
          <ul>
            <li><Link href="/kost">Daftar kost</Link></li>
            <li><Link href="/peta">Peta kost</Link></li>
            <li><Link href="/about">Tentang WayKost</Link></li>
            <li><Link href="/contact">Kontak operator</Link></li>
          </ul>
        </div>
        <div>
          <h3>Kantor Desa</h3>
          <address>
            {SITE.officeAddress}<br />
            {SITE.officeHours}<br />
            <a href={whatsappLink()} target="_blank" rel="noreferrer">WhatsApp {SITE.whatsappDisplay}</a><br />
            <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
          </address>
        </div>
      </div>
      <div className="s-rail s-footer-bottom">
        <span>© {new Date().getFullYear()} Pemerintah {SITE.village}</span>
        <span>Peta dasar © kontributor OpenStreetMap</span>
      </div>
    </footer>
  );
}
