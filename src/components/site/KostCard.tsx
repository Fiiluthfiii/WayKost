import Link from "next/link";
import { TIPE_LABEL, type TipeKey, distanceToItera, hasPrice, periodLabel, rupiah } from "@/lib/site";

export type SiteKost = {
  id: string; slug: string; nama: string; alamat: string; tipe: TipeKey;
  hargaMin: number; periodeSewa: "BULANAN" | "TAHUNAN";
  kamarTersedia: number | null; latitude: number; longitude: number;
  fasilitas?: string[]; image?: string | null;
};

// Select Prisma yang dibutuhkan kartu ini (tanpa kontak/catatan internal).
export const KOST_CARD_SELECT = {
  id: true, slug: true, nama: true, alamat: true, tipe: true, hargaMin: true, periodeSewa: true,
  kamarTersedia: true, latitude: true, longitude: true, fasilitas: true,
  foto: { orderBy: [{ isUtama: "desc" as const }, { sortOrder: "asc" as const }], take: 1, select: { url: true } },
};

export function toSiteKost<T extends Omit<SiteKost, "image"> & { foto: { url: string | null }[] }>({ foto, ...kost }: T): SiteKost {
  return { ...kost, image: foto[0]?.url ?? null };
}

export default function KostCard({ kost }: { kost: SiteKost }) {
  const rooms = kost.kamarTersedia;
  return (
    <Link href={`/kost/${kost.slug}`} className="s-card">
      <div className="s-card-photo">
        {kost.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={kost.image} alt={`Foto ${kost.nama}`} loading="lazy" />
        ) : (
          <span aria-hidden="true">{kost.nama.slice(0, 1)}</span>
        )}
        <em className={`s-tag t-${kost.tipe.toLowerCase()}`}>Kost {TIPE_LABEL[kost.tipe].toLowerCase()}</em>
      </div>
      <div className="s-card-body">
        {hasPrice(kost.hargaMin) ? <p className="s-price">{rupiah(kost.hargaMin)}<small>/{periodLabel(kost.periodeSewa)}</small></p> : <p className="s-price s-price-none">Harga belum didata</p>}
        <h3>{kost.nama}</h3>
        <p className="s-addr">{kost.alamat}</p>
        {!!kost.fasilitas?.length && (
          <p className="s-card-fac">{kost.fasilitas.slice(0, 3).join(" · ")}{kost.fasilitas.length > 3 ? ` · +${kost.fasilitas.length - 3}` : ""}</p>
        )}
        <p className="s-meta">
          <span className={rooms && rooms > 0 ? "is-open" : rooms === 0 ? "is-full" : ""}>
            {rooms == null ? "Kamar belum dicatat" : rooms > 0 ? `${rooms} kamar kosong` : "Kamar penuh"}
          </span>
          <span>{distanceToItera(kost.latitude, kost.longitude)} dari ITERA</span>
        </p>
      </div>
    </Link>
  );
}
