import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validType } from "@/lib/kost";
import { getCurrentUser } from "@/lib/session";
import { diffFields, recordActivity } from "@/lib/activity";

const REQUIRED_TEXT = ["nama", "alamat"] as const;
const OPTIONAL_TEXT = ["deskripsi", "namaPemilik", "kontak", "catatanInternal"] as const;
const REQUIRED_NUMBERS = ["latitude", "longitude", "hargaMin"] as const;
const OPTIONAL_NUMBERS = ["hargaMax", "jumlahKamar", "kamarTersedia"] as const;
const INT_FIELDS = new Set(["hargaMin", "hargaMax", "jumlahKamar", "kamarTersedia"]);
const LOGGED_FIELDS = ["nama", "tipe", "status", "hargaMin", "hargaMax", "periodeSewa", "jumlahKamar", "kamarTersedia", "alamat", "latitude", "longitude", "fasilitas", "deskripsi", "namaPemilik", "kontak", "tampilkanKontak", "catatanInternal"];

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });

  const data: Record<string, unknown> = {};
  for (const key of REQUIRED_TEXT) {
    if (body[key] === undefined) continue;
    const value = String(body[key] ?? "").trim();
    if (!value) return NextResponse.json({ error: "Nama dan alamat tidak boleh kosong." }, { status: 400 });
    data[key] = value;
  }
  for (const key of OPTIONAL_TEXT) if (body[key] !== undefined) data[key] = String(body[key] ?? "").trim() || null;
  for (const key of [...REQUIRED_NUMBERS, ...OPTIONAL_NUMBERS]) {
    if (body[key] === undefined) continue;
    const empty = body[key] === null || body[key] === "";
    if (empty && (REQUIRED_NUMBERS as readonly string[]).includes(key)) return NextResponse.json({ error: "Koordinat dan harga minimum wajib diisi." }, { status: 400 });
    if (empty) { data[key] = null; continue; }
    const value = Number(body[key]);
    if (!Number.isFinite(value) || (INT_FIELDS.has(key) && value < 0)) return NextResponse.json({ error: `Nilai ${key} tidak valid.` }, { status: 400 });
    data[key] = INT_FIELDS.has(key) ? Math.round(value) : value;
  }
  if (body.periodeSewa === "BULANAN" || body.periodeSewa === "TAHUNAN") data.periodeSewa = body.periodeSewa;
  if (body.tipe !== undefined && validType(body.tipe)) data.tipe = body.tipe;
  if (Array.isArray(body.fasilitas)) data.fasilitas = body.fasilitas.map(String).slice(0, 30);
  if (body.status === "DRAFT" || body.status === "TERBIT") data.status = body.status;
  if (body.tampilkanKontak !== undefined) data.tampilkanKontak = Boolean(body.tampilkanKontak);

  const existing = await prisma.kost.findFirst({ where: { id: params.id, deletedAt: null } });
  if (!existing) return NextResponse.json({ error: "Kost tidak ditemukan." }, { status: 404 });
  const kost = await prisma.kost.update({ where: { id: params.id }, data });

  // Catat hanya kolom yang benar-benar berubah, supaya admin lain bisa melihat apa yang diganti.
  const changes = diffFields(existing, data, LOGGED_FIELDS);
  if (changes.length) {
    const statusChange = changes.find((change) => change.field === "status");
    const action = statusChange ? (statusChange.to === "TERBIT" ? "KOST_PUBLISHED" : "KOST_UNPUBLISHED") : "KOST_UPDATED";
    await recordActivity({ action, entity: "Kost", entityId: kost.id, actorId: user.id, details: { nama: kost.nama, changes } });
  }
  return NextResponse.json(kost);
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  const existing = await prisma.kost.findFirst({ where: { id: params.id, deletedAt: null }, select: { id: true, nama: true, status: true } });
  if (!existing) return NextResponse.json({ error: "Kost tidak ditemukan." }, { status: 404 });
  const result = await prisma.kost.updateMany({ where: { id: params.id, deletedAt: null }, data: { deletedAt: new Date(), status: "DRAFT" } });
  if (!result.count) return NextResponse.json({ error: "Kost tidak ditemukan." }, { status: 404 });
  await recordActivity({ action: "KOST_DELETED", entity: "Kost", entityId: existing.id, actorId: user.id, details: { nama: existing.nama, status: existing.status } });
  return NextResponse.json({ ok: true });
}
