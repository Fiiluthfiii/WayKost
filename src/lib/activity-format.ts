/** Label dan format tampilan log aktivitas. Dipakai halaman Log Aktivitas dan dashboard. */

export type ActivityTone = "create" | "update" | "delete" | "info";

export const ACTION_LABEL: Record<string, { label: string; tone: ActivityTone }> = {
  KOST_CREATED: { label: "Menambah kost", tone: "create" },
  KOST_UPDATED: { label: "Mengubah data kost", tone: "update" },
  KOST_PUBLISHED: { label: "Menerbitkan kost", tone: "create" },
  KOST_UNPUBLISHED: { label: "Menarik kost ke draf", tone: "update" },
  KOST_DELETED: { label: "Menghapus kost", tone: "delete" },
  KOST_IMPORTED: { label: "Mengimpor kost dari CSV", tone: "create" },
  KOST_PHOTOS_ADDED: { label: "Menambah foto kost", tone: "update" },
  USER_CREATED: { label: "Menambah akun admin", tone: "create" },
  USER_DELETED: { label: "Menghapus akun admin", tone: "delete" },
  USER_UPDATED: { label: "Mengubah akun admin", tone: "update" },
  USER_LOGIN: { label: "Masuk ke panel admin", tone: "info" },
  MESSAGE_RECEIVED: { label: "Pesan baru dari warga", tone: "info" },
  MESSAGE_STATUS: { label: "Mengubah status pesan", tone: "update" },
  MESSAGE_STATUS_CHANGED: { label: "Mengubah status pesan", tone: "update" },
  MESSAGE_DELETED: { label: "Menghapus pesan", tone: "delete" },
  DATASET_CREATED: { label: "Menambah dataset peta", tone: "create" },
  DATASET_UPDATED: { label: "Mengubah dataset peta", tone: "update" },
  DATASET_DELETED: { label: "Menghapus dataset peta", tone: "delete" },
  DATASET_PHOTOS_UPDATED: { label: "Mengubah foto dataset", tone: "update" },
  WINDROSE_UPSERTED: { label: "Memperbarui data windrose", tone: "update" },
};

/** Kelompok filter di halaman log. */
export const ACTION_GROUPS: { value: string; label: string; actions: string[] }[] = [
  { value: "kost", label: "Data kost", actions: ["KOST_CREATED", "KOST_UPDATED", "KOST_PUBLISHED", "KOST_UNPUBLISHED", "KOST_DELETED", "KOST_IMPORTED", "KOST_PHOTOS_ADDED"] },
  { value: "akun", label: "Akun admin", actions: ["USER_CREATED", "USER_UPDATED", "USER_DELETED", "USER_LOGIN"] },
  { value: "pesan", label: "Pesan warga", actions: ["MESSAGE_RECEIVED", "MESSAGE_STATUS", "MESSAGE_STATUS_CHANGED", "MESSAGE_DELETED"] },
  { value: "peta", label: "Dataset peta", actions: ["DATASET_CREATED", "DATASET_UPDATED", "DATASET_DELETED", "DATASET_PHOTOS_UPDATED", "WINDROSE_UPSERTED"] },
];

export function actionLabel(action: string) {
  return ACTION_LABEL[action] ?? { label: action.replace(/_/g, " ").toLowerCase(), tone: "info" as const };
}

export const FIELD_LABEL: Record<string, string> = {
  nama: "Nama",
  alamat: "Alamat",
  latitude: "Latitude",
  longitude: "Longitude",
  tipe: "Tipe",
  hargaMin: "Harga",
  hargaMax: "Harga maksimum",
  periodeSewa: "Periode sewa",
  jumlahKamar: "Total kamar",
  kamarTersedia: "Kamar kosong",
  fasilitas: "Fasilitas",
  deskripsi: "Deskripsi",
  namaPemilik: "Nama pemilik",
  kontak: "Kontak",
  tampilkanKontak: "Tampilkan kontak",
  catatanInternal: "Catatan internal",
  status: "Status",
};

const VALUE_LABEL: Record<string, string> = {
  PUTRA: "Putra", PUTRI: "Putri", CAMPUR: "Campur",
  BULANAN: "Bulanan", TAHUNAN: "Tahunan",
  DRAFT: "Draf", TERBIT: "Terbit",
  UNREAD: "Belum dibaca", READ: "Sudah dibaca", REPLIED: "Sudah dibalas", ARCHIVED: "Diarsipkan",
};

const MONEY_FIELDS = new Set(["hargaMin", "hargaMax"]);

export function formatFieldValue(field: string, value: unknown): string {
  if (value === null || value === undefined || value === "") return "kosong";
  if (typeof value === "boolean") return value ? "ya" : "tidak";
  if (typeof value === "number" && MONEY_FIELDS.has(field)) return value === 0 ? "belum didata" : `Rp ${value.toLocaleString("id-ID")}`;
  if (typeof value === "number") return value.toLocaleString("id-ID", { maximumFractionDigits: 6 });
  const text = String(value);
  if (VALUE_LABEL[text]) return VALUE_LABEL[text];
  return text.length > 80 ? `${text.slice(0, 80)}…` : text;
}

/** Bentuk detail log yang dipakai pencatatan; semua kolom opsional karena log lama punya bentuk berbeda. */
export type ActivityDetails = {
  nama?: string;
  name?: string;
  email?: string;
  subject?: string;
  category?: string;
  from?: string;
  status?: string;
  count?: number;
  added?: number;
  removed?: number;
  month?: number;
  actorName?: string;
  actorEmail?: string;
  changes?: { field: string; from: unknown; to: unknown }[];
};

export function readDetails(details: unknown): ActivityDetails {
  return details && typeof details === "object" && !Array.isArray(details) ? (details as ActivityDetails) : {};
}

/** Kalimat ringkas tentang objek yang diubah, misalnya nama kost atau email akun. */
export function activitySubject(action: string, details: ActivityDetails): string {
  if (details.nama) return details.nama;
  if (action.startsWith("USER_") && details.email) return details.email;
  if (action.startsWith("MESSAGE_") && details.subject) return `"${details.subject}"${details.from ? ` dari ${details.from}` : ""}`;
  if (action === "KOST_IMPORTED" && details.count != null) return `${details.count} kost (${details.status === "TERBIT" ? "langsung terbit" : "sebagai draf"})`;
  if (details.name) return details.name;
  if (action === "WINDROSE_UPSERTED" && details.month) return `bulan ${details.month}`;
  return "";
}
