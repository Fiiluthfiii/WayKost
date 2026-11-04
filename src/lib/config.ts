// Pengaturan klasifikasi. UBAH DI SINI jika batas kelas kedalaman berbeda.
// Satuan meter, berdasarkan kedalaman maksimum tiap kelas.
// Tentukan batas sebenarnya bersama instansi terkait sebelum ditampilkan ke warga.
export const STATUS_RULES = [
  { maxDepth: 6.6, status: "Dangkal", color: "#29b6f6" },
  { maxDepth: 12.8, status: "Sedang", color: "#1e88e5" },
  { maxDepth: Infinity, status: "Dalam", color: "#0d47a1" },
];

// Gradasi biru dari dangkal (muda) ke dalam (tua).
export const DEPTH_RAMP = [
  "#90d5f5", "#5bb4ee", "#3a9ceb", "#2285e0", "#1a6bc8",
  "#1456b0", "#0e4296", "#0a307f", "#07226b",
];

// Warna bawaan per jenis geometri (huruf kecil, format #rrggbb).
export const DEFAULT_COLOR = "#3b82f6"; // poligon tanpa warna
export const DEFAULT_POINT_COLOR = "#e53935"; // pin merah
export const DEFAULT_LINE_COLOR = "#f57c00"; // garis oranye

export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB
export const MAX_FEATURES = 50000;
