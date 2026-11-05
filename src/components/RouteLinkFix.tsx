"use client";

import { useEffect } from "react";

export default function RouteLinkFix() {
  useEffect(() => {
    if (window.location.hash === "#profil") { window.location.replace("/profile"); return; }
    if (window.location.hash === "#kontak") { window.location.replace("/contact"); return; }
    document.querySelectorAll<HTMLAnchorElement>('a[href="#profil"]').forEach((link) => { link.href = "/profile"; });
    document.querySelectorAll<HTMLAnchorElement>('a[href="#kontak"]').forEach((link) => { link.href = "/contact"; });
    const redirectLegacyLinks = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest<HTMLAnchorElement>("a");
      if (!link) return;
      if (link.hash === "#profil") { event.preventDefault(); window.location.assign("/profile"); }
      if (link.hash === "#kontak") { event.preventDefault(); window.location.assign("/contact"); }
    };
    document.addEventListener("click", redirectLegacyLinks, true);
    return () => document.removeEventListener("click", redirectLegacyLinks, true);
  }, []);
  return null;
}
