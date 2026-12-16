// Impor kost dari CSV lewat terminal, memakai validasi yang sama dengan halaman Admin → Impor.
// Pakai:  npx tsx scripts/import-kost-csv.ts <file.csv>             (hanya memeriksa)
//         npx tsx scripts/import-kost-csv.ts <file.csv> --commit    (simpan sebagai DRAFT)
//         ... --commit --terbit                                     (simpan dan langsung terbit)
import { readFileSync } from "fs";
import { PrismaClient } from "@prisma/client";
import { validateImport } from "../src/lib/kost-import";
import { slugify } from "../src/lib/kost";

const [file, ...flags] = process.argv.slice(2);
if (!file) { console.error("Pakai: npx tsx scripts/import-kost-csv.ts <file.csv> [--commit] [--terbit]"); process.exit(1); }
const commit = flags.includes("--commit");
const status = flags.includes("--terbit") ? "TERBIT" : "DRAFT";
const prisma = new PrismaClient();

(async () => {
  const existing = await prisma.kost.findMany({ where: { deletedAt: null }, select: { nama: true, latitude: true, longitude: true } });
  const { error, rows } = await validateImport(readFileSync(file, "utf8"), existing);
  if (error) throw new Error(error);
  for (const row of rows) {
    const state = !row.data ? "PERBAIKI" : row.duplicate ? "LEWATI " : "SIAP   ";
    console.log(`${state} baris ${row.line}: ${row.nama}${row.duplicate ? ` (${row.duplicate})` : ""}${row.errors.length ? ` - ${row.errors.join("; ")}` : ""}`);
  }
  const ready = rows.filter((row) => row.data && !row.duplicate);
  console.log(`\n${ready.length} siap, ${rows.length - ready.length} dilewati/perlu diperbaiki.`);
  if (!commit) { console.log("Mode periksa: tidak ada yang disimpan. Tambah --commit untuk menyimpan."); return; }
  const stamp = Date.now().toString(36);
  const created = await prisma.$transaction(ready.map((row, index) => prisma.kost.create({
    data: { ...row.data!, slug: `${slugify(row.data!.nama)}-${stamp}${index.toString(36)}`, status },
    select: { nama: true, slug: true },
  })));
  await prisma.activityLog.create({ data: { action: "KOST_IMPORTED", entity: "Kost", details: { count: created.length, status, file } } }).catch(() => undefined);
  console.log(`Tersimpan ${created.length} kost dengan status ${status}.`);
})().catch((caught) => { console.error(caught instanceof Error ? caught.message : caught); process.exitCode = 1; }).finally(() => prisma.$disconnect());
