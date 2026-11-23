import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import "./responsive.css";
import RouteLinkFix from "@/components/RouteLinkFix";

const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-inter", display: "swap" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["500", "600", "700", "800"], variable: "--font-jakarta", display: "swap" });

export const metadata: Metadata = {
  title: "WayKost · Pendataan dan Pemetaan Kost",
  description: "Sistem informasi pendataan dan pemetaan kost Dusun 7, Desa Way Huwi.",
  icons: { icon: "/logo/logo-waykost.png" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${inter.variable} ${jakarta.variable}`}>
      <body><RouteLinkFix />{children}</body>
    </html>
  );
}
