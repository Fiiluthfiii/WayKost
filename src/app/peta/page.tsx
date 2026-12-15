import type { Metadata } from "next";
import SiteHeader from "@/components/site/SiteHeader";
import PetaKost from "@/components/site/PetaKost";

export const metadata: Metadata = { title: "Peta Kost · WayKost" };

export default function PetaPage() {
  return (
    <main className="s s-peta-page">
      <SiteHeader active="peta" />
      <PetaKost />
    </main>
  );
}
