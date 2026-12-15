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

export function rupiah(value: number) {
  return `Rp ${value.toLocaleString("id-ID")}`;
}

export function periodLabel(periode?: string | null) {
  return periode === "TAHUNAN" ? "tahun" : "bulan";
}

export function distanceToItera(lat: number, lon: number) {
  const rad = (v: number) => (v * Math.PI) / 180;
  const a = Math.sin(rad(lat - ITERA.latitude) / 2) ** 2 + Math.cos(rad(ITERA.latitude)) * Math.cos(rad(lat)) * Math.sin(rad(lon - ITERA.longitude) / 2) ** 2;
  const meters = 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return meters < 1000 ? `± ${Math.round(meters / 10) * 10} m` : `± ${(meters / 1000).toFixed(1).replace(".", ",")} km`;
}
