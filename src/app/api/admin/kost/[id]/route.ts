import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validType } from "@/lib/kost";
import { requireUser } from "@/lib/session";

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  await requireUser(); const body = await request.json();
  const data: Record<string, unknown> = {};
  for (const key of ["nama", "alamat", "deskripsi", "namaPemilik", "kontak", "catatanInternal"]) if (body[key] !== undefined) data[key] = body[key] || null;
  for (const key of ["latitude", "longitude", "hargaMin", "hargaMax", "jumlahKamar", "kamarTersedia"]) if (body[key] !== undefined) data[key] = body[key] === null || body[key] === "" ? null : Number(body[key]);
  if (body.periodeSewa === "BULANAN" || body.periodeSewa === "TAHUNAN") data.periodeSewa = body.periodeSewa;
  // Prisma Client lama belum mengenal kolom periodeSewa; migration tetap aman,
  // dan field ini akan dipakai kembali setelah server direstart/regenerate.
  delete data.periodeSewa;
  if (body.tipe !== undefined && validType(body.tipe)) data.tipe = body.tipe;
  if (Array.isArray(body.fasilitas)) data.fasilitas = body.fasilitas.map(String).slice(0, 30);
  if (body.status === "DRAFT" || body.status === "TERBIT") data.status = body.status;
  if (body.tampilkanKontak !== undefined) data.tampilkanKontak = Boolean(body.tampilkanKontak);
  const kost = await prisma.kost.update({ where: { id: params.id }, data });
  if (body.periodeSewa === "BULANAN" || body.periodeSewa === "TAHUNAN") {
    await prisma.$executeRaw`UPDATE "Kost" SET "periodeSewa" = CAST(${body.periodeSewa} AS "PeriodeSewa") WHERE "id" = ${params.id}`;
  }
  return NextResponse.json(kost);
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  await requireUser(); await prisma.kost.update({ where: { id: params.id }, data: { deletedAt: new Date(), status: "DRAFT" } }); return NextResponse.json({ ok: true });
}
