import { parseCsv, detectDelimiter } from "../src/lib/csv";
import { parseRupiah, validateImport } from "../src/lib/kost-import";

let failed = 0;
function check(label: string, actual: unknown, expected: unknown) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"} ${label}${ok ? "" : ` -> ${JSON.stringify(actual)} (harap ${JSON.stringify(expected)})`}`);
}

check("pemisah titik koma", detectDelimiter("nama;tipe;harga\nA;putri;1"), ";");
check("kutip & koma di dalam sel", parseCsv('nama,alamat\n"Kost A","Jl. Durian 3, Blok B"\n'), [["nama", "alamat"], ["Kost A", "Jl. Durian 3, Blok B"]]);
check("kutip ganda di-escape", parseCsv('a\n"Kost ""Cozzy"""')[1], ['Kost "Cozzy"']);
check("baris kosong dibuang", parseCsv("a,b\n\n1,2\n,\n").length, 2);
check("Rp 750.000", parseRupiah("Rp 750.000"), 750000);
check("750rb", parseRupiah("750rb"), 750000);
check("1,5 jt", parseRupiah("1,5 jt"), 1500000);
check("1.500.000,00", parseRupiah("1.500.000,00"), 1500000);
check("kosong", parseRupiah(""), null);
check("teks ngawur", parseRupiah("nego"), "invalid");

(async () => {
  const csv = [
    "Nama Kost;Tipe;Harga;Link Maps;Latitude;Longitude;No HP;Fasilitas",
    "Kost Minang Putri;;Rp 800.000;;-5.3465;105.3121;0813-1111-2222;\"km dalam, WiFi\"",
    "Arkafa Kost;putra;750rb;https://www.google.com/maps/place/Arkafa+Kost/@-5.35,105.31,17z/data=!3d-5.3501!4d105.3149;;;;",
    "Kost Tanpa Titik;campur;;;;;;",
    "Leova Kost;campur;7500000;;-5.3533;105.2944;;",
    "Kost Minang Putri;putri;;;-5.3466;105.3122;;",
    "Kost Aneh;asrama;;;-5.35;105.31;;",
    ";putri;;;-5.35;105.31;;",
  ].join("\n");
  const { error, rows } = await validateImport(csv, [{ nama: "Leova Kost", latitude: -5.35329, longitude: 105.29437 }]);
  check("tanpa error file", error, null);
  const byLine = (line: number) => rows.find((row) => row.line === line)!;
  check("baris 2 valid, tipe ditebak putri", [byLine(2).data?.tipe, byLine(2).data?.hargaMin, byLine(2).data?.kontak, byLine(2).data?.tampilkanKontak], ["PUTRI", 800000, "81311112222", false]);
  check("baris 2 fasilitas dipetakan", byLine(2).data?.fasilitas, ["Kamar Mandi Dalam", "WiFi"]);
  check("baris 3 koordinat dari pin link", [byLine(3).data?.latitude, byLine(3).data?.longitude], [-5.3501, 105.3149]);
  check("baris 4 tanpa titik ditolak", [byLine(4).data, byLine(4).errors.length > 0], [null, true]);
  check("baris 5 duplikat database", byLine(5).duplicate?.startsWith("Sudah ada"), true);
  check("baris 6 duplikat dalam file", byLine(6).duplicate, "Sama dengan baris 2 di file ini");
  check("baris 7 tipe tak dikenal", byLine(7).data, null);
  check("baris 8 nama kosong", byLine(8).errors, ["Nama kost kosong."]);
  check("harga kosong jadi 0 + peringatan", [byLine(6).data?.hargaMin, byLine(6).warnings.some((w) => w.includes("Harga kosong"))], [0, true]);
  if (failed) { console.log(`${failed} gagal`); process.exit(1); }
  console.log("Semua tes impor lulus");
})();
