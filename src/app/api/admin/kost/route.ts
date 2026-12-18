import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { slugify, validType } from "@/lib/kost";
import { getCurrentUser } from "@/lib/session";
import { recordActivity } from "@/lib/activity";

function optionalInt(value: unknown) {
  if (value === undefined || value === null || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? Math.round(number) : Number.NaN;
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  return NextResponse.json(await prisma.kost.findMany({ where: { deletedAt: null }, orderBy: { createdAt: "desc" }, include: { foto: { orderBy: { sortOrder: "asc" } } } }));
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  const body = await request.json().catch(() => null);
  const nama = String(body?.nama ?? "").trim();
  const alamat = String(body?.alamat ?? "").trim();
  const latitude = Number(body?.latitude);
  const longitude = Number(body?.longitude);
  const hargaMin = Number(body?.hargaMin);
  if (!nama || !alamat || !validType(body?.tipe) || body?.latitude === "" || body?.longitude === "" || !Number.isFinite(latitude) || !Number.isFinite(longitude) || body?.hargaMin === "" || !Number.isFinite(hargaMin) || hargaMin < 0) {
    return NextResponse.json({ error: "Nama, alamat, koordinat, tipe, dan harga minimum wajib diisi." }, { status: 400 });
  }
  const hargaMax = optionalInt(body.hargaMax);
  const jumlahKamar = optionalInt(body.jumlahKamar);
  const kamarTersedia = optionalInt(body.kamarTersedia);
  if ([hargaMax, jumlahKamar, kamarTersedia].some((value) => Number.isNaN(value))) {
    return NextResponse.json({ error: "Harga maksimum dan jumlah kamar harus berupa angka positif." }, { status: 400 });
  }
  const slug = `${slugify(nama)}-${Date.now().toString(36)}`;
  const kost = await prisma.kost.create({
    data: {
      nama, slug, alamat, latitude, longitude,
      tipe: body.tipe,
      hargaMin: Math.round(hargaMin),
      hargaMax, jumlahKamar, kamarTersedia,
      periodeSewa: body.periodeSewa === "TAHUNAN" ? "TAHUNAN" : "BULANAN",
      fasilitas: Array.isArray(body.fasilitas) ? body.fasilitas.map(String).slice(0, 30) : [],
      deskripsi: String(body.deskripsi ?? "").trim() || null,
      namaPemilik: String(body.namaPemilik ?? "").trim() || null,
      kontak: String(body.kontak ?? "").trim() || null,
      tampilkanKontak: Boolean(body.tampilkanKontak),
      catatanInternal: String(body.catatanInternal ?? "").trim() || null,
      status: body.status === "TERBIT" ? "TERBIT" : "DRAFT",
      createdById: user.id,
    },
  });
  await recordActivity({ action: "KOST_CREATED", entity: "Kost", entityId: kost.id, actorId: user.id, details: { nama: kost.nama, status: kost.status } });
  return NextResponse.json(kost, { status: 201 });
}
