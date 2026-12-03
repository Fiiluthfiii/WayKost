import Link from "next/link";

export type PublicKost = { id: string; slug: string; nama: string; alamat: string; tipe: "PUTRA" | "PUTRI" | "CAMPUR"; hargaMin: number; hargaMax?: number | null; periodeSewa?: "BULANAN" | "TAHUNAN"; kamarTersedia?: number | null; fasilitas?: string[]; latitude?: number; longitude?: number; image?: string; jarak?: string };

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

export default function KostCard({ kost }: { kost: PublicKost }) {
  const distance = distanceLabel(kost);
  const rooms = kost.kamarTersedia;
  return <article className="wk-kost-card">
    <div className="wk-card-image" role="img" aria-label={`Foto ${kost.nama}`} style={kost.image ? { backgroundImage: `url(${kost.image})` } : undefined}>
      <div className="wk-card-badges">
        {rooms != null && <span className={`wk-room-badge${rooms <= 0 ? " full" : ""}`}>{rooms > 0 ? `Tersedia (${rooms} Kamar)` : "Penuh"}</span>}
        <span className="wk-type-badge">{kost.tipe === "PUTRI" ? "Putri" : kost.tipe === "PUTRA" ? "Putra" : "Campur"}</span>
      </div>
    </div>
    <div className="wk-card-body">
      <div className="wk-card-price"><strong>Rp {kost.hargaMin.toLocaleString("id-ID")}</strong><span>{kost.periodeSewa === "TAHUNAN" ? "/ tahun" : "/ bulan"}</span></div>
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
