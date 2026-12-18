// Info kontak & konstanta situs publik. UBAH DI SINI kalau kontak desa berubah,
// semua halaman publik ikut berubah.
export const SITE = {
  name: "WayKost",
  village: "Desa Way Huwi",
  hamlet: "Dusun 7",
  district: "Kec. Jati Agung, Kab. Lampung Selatan",
  officeAddress: "Balai Desa Way Huwi, Jl. Terusan Ryacudu, Kec. Jati Agung, Lampung Selatan 35365",
  officeHours: "Senin – Jumat, 08.00 – 15.30 WIB",
  whatsappDisplay: "+62 821-7890-0007",
  whatsappNumber: "6282178900007",
  email: "dusun7.wayhuwi@gmail.com",
} as const;

export const ITERA = { latitude: -5.358, longitude: 105.314 };

// Daftar fasilitas yang bisa dipilih operator di formulir kost.
// Filter di halaman daftar kost memakai daftar yang sama supaya nilainya cocok.
export const FASILITAS = [
  "Kamar Mandi Dalam", "AC (Air Conditioner)", "Kasur Busa & Bantal", "Lemari Pakaian Kayu",
  "Meja & Kursi Belajar", "WiFi Fiber 100 Mbps", "Dapur Bersama Gas", "Garasi Motor Pagar",
  "Keamanan CCTV 24 Jam", "Token Listrik Tiap Kamar", "Air Sumur Bor Bersih", "Tempat Jemuran Teduh",
] as const;

export const TIPE_LABEL = { PUTRA: "Putra", PUTRI: "Putri", CAMPUR: "Campur" } as const;
export type TipeKey = keyof typeof TIPE_LABEL;

export function whatsappLink(phone: string = SITE.whatsappNumber) {
  // Nomor bisa tersimpan sebagai 0812..., 812..., +62812..., atau 62812...
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) digits = `62${digits.slice(1)}`;
  else if (digits.startsWith("8")) digits = `62${digits}`;
  return `https://wa.me/${digits}`;
}

/** Nomor HP untuk ditampilkan: selalu diawali 0 dan dikelompokkan 4 digit (0813-6963-0968). */
export function formatPhone(phone: string) {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("62")) digits = `0${digits.slice(2)}`;
  else if (digits.startsWith("8")) digits = `0${digits}`;
  if (digits.length < 8) return phone;
  return digits.replace(/(\d{4})(\d{4})(\d+)/, "$1-$2-$3");
}

export function rupiah(value: number) {
  return `Rp ${value.toLocaleString("id-ID")}`;
}

/** Harga 0 berarti belum didata (mis. hasil impor yang belum dilengkapi). */
export function hasPrice(hargaMin?: number | null) {
  return typeof hargaMin === "number" && hargaMin > 0;
}
export function priceText(hargaMin: number | null | undefined, periode?: string | null) {
  return hasPrice(hargaMin) ? `${rupiah(hargaMin!)}/${periodLabel(periode)}` : "Harga belum didata";
}
export function periodLabel(periode?: string | null) {
  return periode === "TAHUNAN" ? "tahun" : "bulan";
}

/** Harga setara per bulan: sewa tahunan dibagi 12. */
export function monthlyPrice(hargaMin: number, periode?: string | null) {
  return periode === "TAHUNAN" ? Math.round(hargaMin / 12) : hargaMin;
}

/**
 * Rata-rata dan rentang tarif per bulan. Kost yang harganya belum didata (0)
 * tidak ikut dihitung, dan sewa tahunan dibagi 12 dulu.
 */
export function tariffStats(rows: { hargaMin: number; hargaMax?: number | null; periodeSewa?: string | null }[]) {
  const priced = rows.filter((row) => hasPrice(row.hargaMin));
  if (!priced.length) return { count: 0, average: 0, min: 0, max: 0 };
  const mins = priced.map((row) => monthlyPrice(row.hargaMin, row.periodeSewa));
  const maxes = priced.map((row) => monthlyPrice(row.hargaMax ?? row.hargaMin, row.periodeSewa));
  return {
    count: priced.length,
    average: Math.round(mins.reduce((sum, value) => sum + value, 0) / priced.length),
    min: Math.min(...mins),
    max: Math.max(...maxes),
  };
}

/** Filter Prisma untuk rentang harga per bulan; sewa tahunan dibandingkan dengan batas x12. */
export function monthlyPriceWhere(min: number | null | undefined, max: number | null | undefined, maxInclusive = false) {
  const range = (factor: number) => ({
    gte: Math.max((min ?? 0) * factor, 1),
    ...(max != null ? (maxInclusive ? { lte: max * factor } : { lt: max * factor }) : {}),
  });
  return {
    OR: [
      { periodeSewa: "BULANAN" as const, hargaMin: range(1) },
      { periodeSewa: "TAHUNAN" as const, hargaMin: range(12) },
    ],
  };
}

export function distanceToItera(lat: number, lon: number) {
  const rad = (v: number) => (v * Math.PI) / 180;
  const a = Math.sin(rad(lat - ITERA.latitude) / 2) ** 2 + Math.cos(rad(ITERA.latitude)) * Math.cos(rad(lat)) * Math.sin(rad(lon - ITERA.longitude) / 2) ** 2;
  const meters = 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return meters < 1000 ? `± ${Math.round(meters / 10) * 10} m` : `± ${(meters / 1000).toFixed(1).replace(".", ",")} km`;
}
