import type { Metadata } from "next";
import "./globals.css";
import RouteLinkFix from "@/components/RouteLinkFix";

export const metadata: Metadata = {
  title: "WebGIS PETANG",
  description: "Peta interaktif kedalaman perairan dan zona aman/bahaya untuk warga.",
  icons: { icon: "/logo/logo_kkn.png" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body><RouteLinkFix />{children}</body>
    </html>
  );
}
