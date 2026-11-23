import WayKostHeader from "@/components/WayKostHeader";
import KostInteractiveMap from "@/components/KostInteractiveMap";

export default function PetaPage() {
  return <main className="wk-page wk-map-page"><WayKostHeader active="map" /><KostInteractiveMap /></main>;
}
