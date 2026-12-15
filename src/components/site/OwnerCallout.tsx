import Link from "next/link";
import { SITE, whatsappLink } from "@/lib/site";

export default function OwnerCallout() {
  return (
    <section className="s-owner">
      <div className="s-rail s-owner-inner">
        <div>
          <h2>Punya kost di {SITE.hamlet}?</h2>
          <p>Daftarkan kost Anda ke data desa supaya mudah ditemukan pencari kost. Gratis, dibantu operator dusun.</p>
        </div>
        <div className="s-owner-actions">
          <a href={whatsappLink()} target="_blank" rel="noreferrer" className="s-btn s-btn-light">Chat operator di WhatsApp</a>
          <Link href="/contact" className="s-btn s-btn-outline">Kirim pesan</Link>
        </div>
      </div>
    </section>
  );
}
