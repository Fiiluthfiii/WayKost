import type { Metadata } from "next";
import "./globals.css";
import RouteLinkFix from "@/components/RouteLinkFix";

export const metadata: Metadata = {
  title: "WayKost · Pendataan dan Pemetaan Kost",
  description: "Sistem informasi pendataan dan pemetaan kost Dusun 7, Desa Way Huwi.",
  icons: { icon: "/logo/logo_kkn.png" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body><RouteLinkFix />{children}</body>
    </html>
  );
}
