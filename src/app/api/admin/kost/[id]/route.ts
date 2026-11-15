import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validType } from "@/lib/kost";
import { requireUser } from "@/lib/session";

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  await requireUser(); const body = await request.json();
  const data: Record<string, unknown> = {};
  for (const key of ["nama", "alamat", "deskripsi", "namaPemilik", "kontak", "catatanInternal"]) if (body[key] !== undefined) data[key] = body[key] || null;
  for (const key of ["latitude", "longitude", "hargaMin", "hargaMax", "jumlahKamar", "kamarTersedia"]) if (body[key] !== undefined) data[key] = body[key] === null || body[key] === "" ? null : Number(body[key]);
  if (body.tipe !== undefined && validType(body.tipe)) data.tipe = body.tipe;
  if (Array.isArray(body.fasilitas)) data.fasilitas = body.fasilitas.map(String).slice(0, 30);
  if (body.status === "DRAFT" || body.status === "TERBIT") data.status = body.status;
  if (body.tampilkanKontak !== undefined) data.tampilkanKontak = Boolean(body.tampilkanKontak);
  const kost = await prisma.kost.update({ where: { id: params.id }, data });
  return NextResponse.json(kost);
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  await requireUser(); await prisma.kost.update({ where: { id: params.id }, data: { deletedAt: new Date(), status: "DRAFT" } }); return NextResponse.json({ ok: true });
}
