import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { slugify, validType } from "@/lib/kost";
import { requireUser } from "@/lib/session";

export async function GET() {
  await requireUser();
  return NextResponse.json(await prisma.kost.findMany({ where: { deletedAt: null }, orderBy: { createdAt: "desc" }, include: { foto: { orderBy: { sortOrder: "asc" } } } }));
}

export async function POST(request: NextRequest) {
  const user = await requireUser();
  const body = await request.json();
  if (!body.nama || !body.alamat || !validType(body.tipe) || !Number.isFinite(Number(body.latitude)) || !Number.isFinite(Number(body.longitude)) || !Number.isFinite(Number(body.hargaMin))) return NextResponse.json({ error: "Nama, alamat, koordinat, tipe, dan harga minimum wajib diisi." }, { status: 400 });
  const base = slugify(body.nama);
  const slug = `${base}-${Date.now().toString(36)}`;
  const kost = await prisma.kost.create({ data: { nama: body.nama.trim(), slug, alamat: body.alamat.trim(), latitude: Number(body.latitude), longitude: Number(body.longitude), tipe: body.tipe, hargaMin: Number(body.hargaMin), hargaMax: body.hargaMax ? Number(body.hargaMax) : null, jumlahKamar: body.jumlahKamar ? Number(body.jumlahKamar) : null, kamarTersedia: body.kamarTersedia ? Number(body.kamarTersedia) : null, fasilitas: Array.isArray(body.fasilitas) ? body.fasilitas.map(String).slice(0, 30) : [], deskripsi: body.deskripsi || null, namaPemilik: body.namaPemilik || null, kontak: body.kontak || null, tampilkanKontak: Boolean(body.tampilkanKontak), catatanInternal: body.catatanInternal || null, status: body.status === "TERBIT" ? "TERBIT" : "DRAFT", createdById: user.id } });
  return NextResponse.json(kost, { status: 201 });
}
