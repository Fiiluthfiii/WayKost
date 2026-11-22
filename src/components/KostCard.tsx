import Link from "next/link";

export type PublicKost = { id: string; slug: string; nama: string; alamat: string; tipe: "PUTRA" | "PUTRI" | "CAMPUR"; hargaMin: number; hargaMax?: number | null; kamarTersedia?: number | null; fasilitas?: string[]; latitude?: number; longitude?: number; image?: string; jarak?: string };
const demoImages = ["https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=900&q=80", "https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=900&q=80", "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=80", "https://images.unsplash.com/photo-1615874694520-474822394e73?auto=format&fit=crop&w=900&q=80"];
export function demoKosts(): PublicKost[] { return [{ id: "demo-1", slug: "kost-graha-ryacudu-putra", nama: "Kost Graha Ryacudu Putra", alamat: "Jl. Terusan Ryacudu, RT 01 Dusun 7", tipe: "PUTRA", hargaMin: 700000, kamarTersedia: 1, fasilitas: ["WiFi", "AC", "Dapur"], image: demoImages[0], jarak: "450m ke Gerbang ITERA" }, { id: "demo-2", slug: "kost-pucuk-sari", nama: "Kost Pucuk Sari", alamat: "Gang Melati No. 14, Dusun 7", tipe: "PUTRI", hargaMin: 650000, kamarTersedia: 3, fasilitas: ["WiFi", "KM Dalam", "Kasur"], image: demoImages[1], jarak: "350m ke Gerbang ITERA" }, { id: "demo-3", slug: "wisma-cendekia-utama", nama: "Wisma Cendekia Utama", alamat: "Jl. Flamboyan No. 2A, Dusun 7", tipe: "CAMPUR", hargaMin: 1100000, kamarTersedia: 4, fasilitas: ["AC", "KM Dalam", "CCTV"], image: demoImages[2], jarak: "200m ke Gerbang ITERA" }, { id: "demo-4", slug: "kost-melati-asri", nama: "Kost Melati Asri Dusun 7", alamat: "RT 04 Dusun 7, Way Huwi", tipe: "PUTRI", hargaMin: 550000, kamarTersedia: 2, fasilitas: ["WiFi", "Kasur", "Listrik"], image: demoImages[3], jarak: "600m ke Gerbang ITERA" }]; }

const ITERA = { latitude: -5.358, longitude: 105.314 };
function distanceLabel(kost: PublicKost): string | null {
  if (kost.jarak) return kost.jarak;
  if (typeof kost.latitude !== "number" || typeof kost.longitude !== "number") return null;
  const rad = (value: number) => (value * Math.PI) / 180;
  const dLat = rad(kost.latitude - ITERA.latitude);
  const dLon = rad(kost.longitude - ITERA.longitude);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(ITERA.latitude)) * Math.cos(rad(kost.latitude)) * Math.sin(dLon / 2) ** 2;
  const meters = 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return meters < 1000 ? `${Math.round(meters)}m Gerbang Kampus` : `${(meters / 1000).toFixed(1).replace(".", ",")} km Gerbang Kampus`;
}

export default function KostCard({ kost, index = 0 }: { kost: PublicKost; index?: number }) {
  const distance = distanceLabel(kost);
  const rooms = kost.kamarTersedia;
  return <article className="wk-kost-card">
    <div className="wk-card-image" role="img" aria-label={`Foto ${kost.nama}`} style={{ backgroundImage: `url(${kost.image || demoImages[index % demoImages.length]})` }}>
      <div className="wk-card-badges">
        {rooms != null && <span className={`wk-room-badge${rooms <= 0 ? " full" : ""}`}>{rooms > 0 ? `Tersedia (${rooms} Kamar)` : "Penuh"}</span>}
        <span className="wk-type-badge">{kost.tipe === "PUTRI" ? "Putri" : kost.tipe === "PUTRA" ? "Putra" : "Campur"}</span>
      </div>
    </div>
    <div className="wk-card-body">
      <div className="wk-card-price"><strong>Rp {kost.hargaMin.toLocaleString("id-ID")}</strong><span>/ bln</span></div>
      <h3>{kost.nama}</h3>
      <p>{kost.alamat}</p>
      {!!kost.fasilitas?.length && <div className="wk-facility-row">{kost.fasilitas.slice(0, 3).map((f) => <span key={f}>{f}</span>)}</div>}
      <div className="wk-card-bottom">
        {distance && <span className="wk-card-distance">⌖ {distance}</span>}
        <Link href={`/kost/${kost.slug}`}>Lihat Detail <span aria-hidden="true">→</span></Link>
      </div>
    </div>
  </article>;
}
