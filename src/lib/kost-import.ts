// Validasi dan normalisasi baris impor kost dari CSV.
// Dipakai server (pratinjau dan simpan) dan skrip tes.
import { parseCsv } from "./csv";
import { FASILITAS, ITERA } from "./site";
import { coordinatesFromInput, parseCoordinates } from "./maps-link";

export const IMPORT_COLUMNS = [
  "nama", "tipe", "harga_min", "harga_max", "periode", "jumlah_kamar", "kamar_kosong",
  "alamat", "link_maps", "latitude", "longitude", "nama_pemilik", "kontak", "tampilkan_kontak",
  "fasilitas", "deskripsi", "catatan_internal",
] as const;
type Column = (typeof IMPORT_COLUMNS)[number];

export const MAX_IMPORT_ROWS = 500;
export const DEFAULT_ALAMAT = "Perumahan Pemda, Desa Way Huwi, Kec. Jati Agung, Lampung Selatan";

// Nama kolom yang juga diterima (huruf kecil, tanpa spasi/tanda baca).
const ALIASES: Record<string, Column> = {
  nama: "nama", namakost: "nama", name: "nama",
  tipe: "tipe", jenis: "tipe", kategori: "tipe", tipekost: "tipe",
  harga: "harga_min", hargamin: "harga_min", hargaminimum: "harga_min", hargasewa: "harga_min", sewa: "harga_min", price: "harga_min",
  hargamax: "harga_max", hargamaks: "harga_max", hargamaksimum: "harga_max", hargamaximum: "harga_max",
  periode: "periode", periodesewa: "periode",
  jumlahkamar: "jumlah_kamar", totalkamar: "jumlah_kamar", kamar: "jumlah_kamar",
  kamarkosong: "kamar_kosong", kamartersedia: "kamar_kosong", sisakamar: "kamar_kosong",
  alamat: "alamat", address: "alamat",
  linkmaps: "link_maps", linkgooglemaps: "link_maps", googlemaps: "link_maps", maps: "link_maps", link: "link_maps", lokasi: "link_maps",
  latitude: "latitude", lat: "latitude", lintang: "latitude",
  longitude: "longitude", lng: "longitude", lon: "longitude", long: "longitude", bujur: "longitude",
  koordinat: "link_maps", titikkoordinat: "link_maps",
  namapemilik: "nama_pemilik", pemilik: "nama_pemilik", pengelola: "nama_pemilik",
  kontak: "kontak", nomor: "kontak", nomorkost: "kontak", nohp: "kontak", nomorhp: "kontak", whatsapp: "kontak", wa: "kontak", telepon: "kontak", telp: "kontak",
  tampilkankontak: "tampilkan_kontak", kontakpublik: "tampilkan_kontak",
  fasilitas: "fasilitas", facilities: "fasilitas",
  deskripsi: "deskripsi", keterangan: "deskripsi", description: "deskripsi",
  catatan: "catatan_internal", catataninternal: "catatan_internal",
};

const FACILITY_ALIASES: Record<string, (typeof FASILITAS)[number]> = {
  "km dalam": "Kamar Mandi Dalam", "kamar mandi dalam": "Kamar Mandi Dalam",
  ac: "AC (Air Conditioner)", "air conditioner": "AC (Air Conditioner)",
  cctv: "Keamanan CCTV 24 Jam", "token listrik": "Token Listrik Tiap Kamar",
  "dapur bersama": "Dapur Bersama Gas", "parkir motor": "Garasi Motor Pagar",
};

export type ImportedKost = {
  nama: string; tipe: "PUTRA" | "PUTRI" | "CAMPUR"; hargaMin: number; hargaMax: number | null;
  periodeSewa: "BULANAN" | "TAHUNAN"; jumlahKamar: number | null; kamarTersedia: number | null;
  alamat: string; latitude: number; longitude: number; namaPemilik: string | null; kontak: string | null;
  tampilkanKontak: boolean; fasilitas: string[]; deskripsi: string | null; catatanInternal: string | null;
};

export type ImportRow = {
  line: number;
  nama: string;
  data: ImportedKost | null;
  errors: string[];
  warnings: string[];
  duplicate: string | null;
};

export type ExistingKost = { nama: string; latitude: number; longitude: number };

const normalizeKey = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "");
const normalizeName = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, " ").replace(/\b(kost|kos|kosan|kostan)\b/g, "").trim();

function metersBetween(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) {
  const rad = (v: number) => (v * Math.PI) / 180;
  const h = Math.sin(rad(b.latitude - a.latitude) / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(rad(b.longitude - a.longitude) / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/** "Rp 750.000", "750rb", "1,5 jt", "750000" -> angka rupiah. Kosong -> null. */
export function parseRupiah(raw: string): number | null | "invalid" {
  const text = raw.trim().toLowerCase().replace(/\s+/g, "");
  if (!text || text === "-") return null;
  const unit = text.match(/(jt|juta|rb|ribu|k)$/)?.[1];
  let number = text.replace(/^rp\.?/, "").replace(/(jt|juta|rb|ribu|k)$/, "").replace(/\/(bln|bulan|thn|tahun)$/, "");
  if (unit) {
    number = number.replace(",", ".");
    const value = Number(number);
    if (!Number.isFinite(value)) return "invalid";
    return Math.round(value * (unit === "jt" || unit === "juta" ? 1_000_000 : 1_000));
  }
  // Format Indonesia: titik/koma pemisah ribuan, mis. 750.000 atau 1.500.000,00
  number = number.replace(/,00$/, "").replace(/[.,](?=\d{3}(\D|$))/g, "");
  const value = Number(number);
  return Number.isFinite(value) && value >= 0 ? Math.round(value) : "invalid";
}

function parseCount(raw: string): number | null | "invalid" {
  const text = raw.trim();
  if (!text || text === "-") return null;
  const value = Number(text.replace(/[^\d]/g, ""));
  return /\d/.test(text) && Number.isFinite(value) ? value : "invalid";
}

function parseTipe(raw: string, nama: string): { tipe: ImportedKost["tipe"]; guessed: boolean } | null {
  const text = raw.trim().toLowerCase();
  if (/putri|puteri|wanita|perempuan|cewek|akhwat/.test(text)) return { tipe: "PUTRI", guessed: false };
  if (/putra|pria|laki|cowok|ikhwan/.test(text)) return { tipe: "PUTRA", guessed: false };
  if (/campur|umum|pasutri|bebas|mix/.test(text)) return { tipe: "CAMPUR", guessed: false };
  if (text) return null;
  const name = nama.toLowerCase();
  if (/putri|puteri/.test(name)) return { tipe: "PUTRI", guessed: true };
  if (/putra/.test(name)) return { tipe: "PUTRA", guessed: true };
  return { tipe: "CAMPUR", guessed: true };
}

function parseFacilities(raw: string) {
  const parts = raw.split(/[;|\n]|,(?![^(]*\))/).map((item) => item.trim()).filter(Boolean);
  const result: string[] = [];
  for (const part of parts) {
    const lower = part.toLowerCase();
    const canonical = FASILITAS.find((item) => item.toLowerCase() === lower) ?? FACILITY_ALIASES[lower] ?? part.slice(0, 60);
    if (!result.includes(canonical)) result.push(canonical);
  }
  return result.slice(0, 30);
}

function normalizePhone(raw: string) {
  const digits = raw.replace(/[^\d+]/g, "").replace(/^\+/, "");
  if (!digits) return null;
  if (digits.startsWith("62")) return digits.slice(2);
  if (digits.startsWith("0")) return digits.slice(1);
  return digits;
}

export function readImportTable(csv: string) {
  const table = parseCsv(csv);
  if (!table.length) return { error: "File CSV kosong.", header: [] as (Column | null)[], rows: [] as string[][] };
  const header = table[0].map((cell) => ALIASES[normalizeKey(cell)] ?? null);
  if (!header.includes("nama")) return { error: "Kolom \"nama\" tidak ditemukan di baris pertama. Pakai template impor dari halaman ini.", header, rows: [] };
  return { error: null, header, rows: table.slice(1) };
}

export async function validateImport(csv: string, existing: ExistingKost[]): Promise<{ error: string | null; rows: ImportRow[]; unknownColumns: string[] }> {
  const { error, header, rows } = readImportTable(csv);
  if (error) return { error, rows: [], unknownColumns: [] };
  if (rows.length > MAX_IMPORT_ROWS) return { error: `Maksimal ${MAX_IMPORT_ROWS} baris sekali impor. File ini berisi ${rows.length} baris.`, rows: [], unknownColumns: [] };
  const rawHeader = parseCsv(csv)[0];
  const unknownColumns = rawHeader.filter((_, index) => header[index] === null).map((cell) => cell.trim()).filter(Boolean);

  const seenNames = new Map<string, number>();
  const result: ImportRow[] = [];
  let shortLinks = 0;

  for (let index = 0; index < rows.length; index += 1) {
    const cells = rows[index];
    const get = (column: Column) => {
      const at = header.indexOf(column);
      return at >= 0 ? (cells[at] ?? "").trim() : "";
    };
    const line = index + 2;
    const errors: string[] = [];
    const warnings: string[] = [];
    const nama = get("nama").slice(0, 120);
    if (!nama) {
      result.push({ line, nama: "", data: null, errors: ["Nama kost kosong."], warnings, duplicate: null });
      continue;
    }

    // Koordinat: kolom latitude/longitude dulu, lalu link_maps.
    let latitude: number | null = null;
    let longitude: number | null = null;
    const latText = get("latitude").replace(",", ".");
    const lngText = get("longitude").replace(",", ".");
    if (latText && lngText) {
      const point = parseCoordinates(`${latText}, ${lngText}`);
      if (point) ({ latitude, longitude } = point);
      else errors.push("Latitude/longitude tidak valid.");
    } else if (latText && !lngText) {
      const point = parseCoordinates(latText); // "lat, lng" ditulis di satu kolom
      if (point) ({ latitude, longitude } = point);
    }
    const link = get("link_maps");
    if (latitude == null && link) {
      const isShort = /goo\.gl|g\.co\//.test(link);
      if (isShort && shortLinks >= 100) errors.push("Terlalu banyak link pendek dalam satu impor (maks. 100). Pecah file-nya.");
      else {
        if (isShort) shortLinks += 1;
        const point = await coordinatesFromInput(link).catch(() => null);
        if (point) ({ latitude, longitude } = point);
        else errors.push("Koordinat tidak terbaca dari link_maps. Salin ulang link dari tombol Bagikan di Google Maps, atau isi latitude & longitude.");
      }
    }
    if (latitude == null && !errors.length) errors.push("Titik lokasi kosong. Isi link_maps atau latitude & longitude supaya kost muncul di peta.");

    if (latitude != null && longitude != null) {
      const far = metersBetween({ latitude, longitude }, ITERA);
      if (far > 6000) warnings.push(`Titik berjarak ${(far / 1000).toFixed(1)} km dari ITERA. Pastikan koordinatnya benar.`);
    }

    const tipe = parseTipe(get("tipe"), nama);
    if (!tipe) errors.push(`Tipe "${get("tipe")}" tidak dikenal. Pakai putra, putri, atau campur.`);
    else if (tipe.guessed) warnings.push(`Tipe kosong, dianggap ${tipe.tipe.toLowerCase()}.`);

    const hargaMin = parseRupiah(get("harga_min"));
    const hargaMax = parseRupiah(get("harga_max"));
    if (hargaMin === "invalid") errors.push(`Harga "${get("harga_min")}" tidak bisa dibaca.`);
    else if (hargaMin == null) warnings.push("Harga kosong, tampil sebagai \"Harga belum didata\".");
    if (hargaMax === "invalid") errors.push(`Harga maksimum "${get("harga_max")}" tidak bisa dibaca.`);

    const jumlahKamar = parseCount(get("jumlah_kamar"));
    const kamarTersedia = parseCount(get("kamar_kosong"));
    if (jumlahKamar === "invalid") errors.push("Jumlah kamar harus angka.");
    if (kamarTersedia === "invalid") errors.push("Kamar kosong harus angka.");
    if (typeof jumlahKamar === "number" && typeof kamarTersedia === "number" && kamarTersedia > jumlahKamar) warnings.push("Kamar kosong lebih banyak dari jumlah kamar.");

    let alamat = get("alamat").slice(0, 250);
    if (!alamat) { alamat = DEFAULT_ALAMAT; warnings.push("Alamat kosong, diisi alamat umum Perumahan Pemda."); }

    const kontak = normalizePhone(get("kontak"));
    const tampilkan = /^(ya|y|yes|true|1|tampil|tampilkan)$/i.test(get("tampilkan_kontak"));
    const periode = /tahun|thn|year/i.test(get("periode")) ? "TAHUNAN" : "BULANAN";

    // Duplikat: nama sama, atau titik < 10 m dari kost yang sudah ada.
    const key = normalizeName(nama);
    let duplicate: string | null = null;
    const sameInDb = existing.find((item) => normalizeName(item.nama) === key || (latitude != null && longitude != null && metersBetween(item, { latitude, longitude }) < 10));
    if (sameInDb) duplicate = `Sudah ada di database: ${sameInDb.nama}`;
    else if (seenNames.has(key)) duplicate = `Sama dengan baris ${seenNames.get(key)} di file ini`;
    else seenNames.set(key, line);

    const data: ImportedKost | null = errors.length || !tipe || latitude == null || longitude == null ? null : {
      nama, tipe: tipe.tipe,
      hargaMin: typeof hargaMin === "number" ? hargaMin : 0,
      hargaMax: typeof hargaMax === "number" && typeof hargaMin === "number" && hargaMax > hargaMin ? hargaMax : null,
      periodeSewa: periode,
      jumlahKamar: typeof jumlahKamar === "number" ? jumlahKamar : null,
      kamarTersedia: typeof kamarTersedia === "number" ? kamarTersedia : null,
      alamat, latitude, longitude,
      namaPemilik: get("nama_pemilik").slice(0, 120) || null,
      kontak,
      tampilkanKontak: Boolean(kontak) && tampilkan,
      fasilitas: parseFacilities(get("fasilitas")),
      deskripsi: get("deskripsi").slice(0, 2000) || null,
      catatanInternal: [get("catatan_internal"), "Diimpor dari CSV"].filter(Boolean).join(" · ").slice(0, 1000),
    };
    result.push({ line, nama, data, errors, warnings, duplicate });
  }
  return { error: null, rows: result, unknownColumns };
}
