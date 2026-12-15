import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

function csv(value: unknown) { return `"${String(value ?? "").replace(/"/g, '""')}"`; }

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  const rows = await prisma.kost.findMany({ where: { deletedAt: null }, orderBy: { createdAt: "desc" } });
  const header = ["ID", "Nama Kost", "Alamat", "Tipe", "Periode Sewa", "Pemilik", "Kontak", "Harga Minimum", "Harga Maksimum", "Jumlah Kamar", "Kamar Tersedia", "Status"].map(csv).join(",");
  const body = rows.map((row) => [row.id, row.nama, row.alamat, row.tipe, row.periodeSewa, row.namaPemilik, row.kontak, row.hargaMin, row.hargaMax, row.jumlahKamar, row.kamarTersedia, row.status].map(csv).join(",")).join("\r\n");
  return new NextResponse(`\uFEFF${header}\r\n${body}`, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": "attachment; filename=waykost-direktori.csv" } });
}
