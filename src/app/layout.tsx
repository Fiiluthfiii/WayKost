import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import "./responsive.css";
import "./site.css";
import RouteLinkFix from "@/components/RouteLinkFix";

const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-inter", display: "swap" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["500", "600", "700", "800"], variable: "--font-jakarta", display: "swap" });
// Font judul halaman publik (Source Serif 4, lisensi OFL). Disimpan lokal di src/fonts
// supaya build tidak bergantung pada unduhan Google Fonts.
const serif = localFont({
  src: [
    { path: "../fonts/source-serif-4-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../fonts/source-serif-4-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "../fonts/source-serif-4-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-serif",
  display: "swap",
  fallback: ["Georgia", "Times New Roman", "serif"],
});

export const metadata: Metadata = {
  title: "WayKost · Pendataan dan Pemetaan Kost",
  description: "Sistem informasi pendataan dan pemetaan kost Dusun 7, Desa Way Huwi.",
  icons: { icon: "/logo/logo-waykost.png" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${inter.variable} ${jakarta.variable} ${serif.variable}`}>
      <body><RouteLinkFix />{children}</body>
    </html>
  );
}
