import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { deleteR2Object, putR2Object } from "@/lib/r2";
import { getCurrentUser } from "@/lib/session";
import { recordActivity } from "@/lib/activity";

export const runtime = "nodejs";
const MAX_PHOTOS = 5;
const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function POST(request: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  const kost = await prisma.kost.findUnique({ where: { id: params.id, deletedAt: null }, select: { id: true, slug: true, nama: true } });
  if (!kost) return NextResponse.json({ error: "Kost tidak ditemukan." }, { status: 404 });
  const form = await request.formData().catch(() => null);
  const files = form?.getAll("photos").filter((item): item is File => item instanceof File && item.size > 0) ?? [];
  if (!files.length) return NextResponse.json({ error: "Pilih minimal satu foto." }, { status: 400 });
  const current = await prisma.kostPhoto.count({ where: { kostId: kost.id } });
  if (current + files.length > MAX_PHOTOS) return NextResponse.json({ error: `Maksimal ${MAX_PHOTOS} foto per kost.` }, { status: 422 });
  const uploaded: { id: string; key: string }[] = [];
  const createdIds: string[] = [];
  try {
    for (const file of files) {
      if (!TYPES.has(file.type)) throw new Error(`${file.name}: gunakan JPG, PNG, atau WebP.`);
      if (file.size > MAX_BYTES) throw new Error(`${file.name}: ukuran maksimal 5 MB.`);
      const photo = await prisma.kostPhoto.create({ data: { kostId: kost.id, objectKey: `pending/${crypto.randomUUID()}`, originalName: file.name, sortOrder: current + uploaded.length, isUtama: current === 0 && uploaded.length === 0 }, select: { id: true } });
      createdIds.push(photo.id);
      const safe = file.name.toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "") || "foto";
      const key = `kosts/${kost.id}/photos/${photo.id}-${safe}`;
      await putR2Object(key, new Uint8Array(await file.arrayBuffer()), file.type);
      await prisma.kostPhoto.update({ where: { id: photo.id }, data: { objectKey: key, url: `/api/kost/${kost.slug}/photos/${photo.id}` } });
      uploaded.push({ id: photo.id, key });
    }
    await recordActivity({ action: "KOST_PHOTOS_ADDED", entity: "Kost", entityId: kost.id, actorId: user.id, details: { nama: kost.nama, added: uploaded.length } });
    return NextResponse.json({ ok: true, added: uploaded.length });
  } catch (error) {
    await Promise.all(uploaded.map((item) => deleteR2Object(item.key).catch(() => undefined)));
    // Hapus juga baris foto yang sudah dibuat tetapi gagal diunggah ke R2.
    if (createdIds.length) await prisma.kostPhoto.deleteMany({ where: { id: { in: createdIds } } });
    return NextResponse.json({ error: error instanceof Error ? error.message : "Upload foto gagal." }, { status: 422 });
  }
}
