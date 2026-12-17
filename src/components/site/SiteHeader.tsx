import Link from "next/link";
import Image from "next/image";
import { SITE, whatsappLink } from "@/lib/site";

type Active = "home" | "kost" | "peta" | "about" | "contact";

const LINKS: { href: string; label: string; key: Active }[] = [
  { href: "/", label: "Beranda", key: "home" },
  { href: "/kost", label: "Daftar Kost", key: "kost" },
  { href: "/peta", label: "Peta", key: "peta" },
  { href: "/about", label: "Tentang", key: "about" },
  { href: "/contact", label: "Kontak", key: "contact" },
];

export default function SiteHeader({ active }: { active?: Active }) {
  return (
    <>
      <div className="s-strip">
        <div className="s-rail s-strip-inner">
          <span>Layanan informasi kost Pemerintah {SITE.village}, {SITE.hamlet}</span>
          <a href={whatsappLink()} target="_blank" rel="noreferrer"><span className="s-strip-long">Butuh bantuan? </span>WhatsApp operator {SITE.whatsappDisplay}</a>
        </div>
      </div>
      <header className="s-header">
        <div className="s-rail s-header-inner">
          <Link href="/" className="s-brand" aria-label="WayKost, beranda">
            <Image src="/logo/logo-waykost.png" alt="" width={44} height={40} priority />
            <span>
              <b>{SITE.name}</b>
              <small>{SITE.village} · {SITE.hamlet}</small>
            </span>
          </Link>
          <nav className="s-nav" aria-label="Menu utama">
            {LINKS.map((link) => (
              <Link key={link.key} href={link.href} aria-current={active === link.key ? "page" : undefined}>{link.label}</Link>
            ))}
          </nav>
          <Link href="/admin/login" className="s-admin">Masuk operator</Link>
          <details className="s-menu">
            <summary>Menu</summary>
            <nav aria-label="Menu utama (ponsel)">
              {LINKS.map((link) => (
                <Link key={link.key} href={link.href} aria-current={active === link.key ? "page" : undefined}>{link.label}</Link>
              ))}
              <Link href="/admin/login">Masuk operator</Link>
            </nav>
          </details>
        </div>
      </header>
    </>
  );
}
