import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { recordActivity } from "@/lib/activity";
import { deleteR2Object, putR2Object, r2ObjectKey } from "@/lib/r2";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_PHOTOS = 12;
const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  const dataset = await prisma.dataset.findUnique({ where: { id: params.id }, select: { id: true, name: true, photos: { select: { id: true }, orderBy: { sortOrder: "desc" }, take: 1 } } });
  if (!dataset) return NextResponse.json({ error: "Layer tidak ditemukan." }, { status: 404 });
  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Form foto tidak valid." }, { status: 400 });
  const files = form.getAll("photos").filter((value): value is File => value instanceof File && value.size > 0);
  if (!files.length) return NextResponse.json({ error: "Pilih minimal satu foto." }, { status: 400 });
  if (files.length > MAX_PHOTOS) return NextResponse.json({ error: `Maksimal ${MAX_PHOTOS} foto per upload.` }, { status: 422 });

  const currentCount = await prisma.datasetPhoto.count({ where: { datasetId: dataset.id } });
  if (currentCount + files.length > MAX_PHOTOS) return NextResponse.json({ error: `Layer ini maksimal memiliki ${MAX_PHOTOS} foto.` }, { status: 422 });

  const uploaded: { id: string; key: string }[] = [];
  const createdIds: string[] = [];
  try {
    for (const file of files) {
      if (!ALLOWED_TYPES.has(file.type)) throw new Error(`Format ${file.name} tidak didukung. Gunakan JPG, PNG, atau WebP.`);
      if (file.size > MAX_PHOTO_BYTES) throw new Error(`Ukuran ${file.name} melebihi 10 MB.`);
      const photo = await prisma.datasetPhoto.create({ data: { datasetId: dataset.id, objectKey: `pending/${crypto.randomUUID()}`, originalName: file.name, contentType: file.type, size: file.size, sortOrder: currentCount + uploaded.length }, select: { id: true } });
      createdIds.push(photo.id);
      const key = r2ObjectKey(dataset.id, photo.id, file.name);
      await putR2Object(key, new Uint8Array(await file.arrayBuffer()), file.type);
      uploaded.push({ id: photo.id, key });
      await prisma.datasetPhoto.update({ where: { id: photo.id }, data: { objectKey: key } });
    }
    await recordActivity({ action: "DATASET_PHOTOS_UPDATED", entity: "Dataset", entityId: dataset.id, actorId: user.id, details: { name: dataset.name, added: uploaded.length } });
    return NextResponse.json({ ok: true, added: uploaded.length });
  } catch (error) {
    await Promise.all(uploaded.map((item) => deleteR2Object(item.key).catch(() => undefined)));
    if (createdIds.length) await prisma.datasetPhoto.deleteMany({ where: { id: { in: createdIds } } });
    const message = error instanceof Error ? error.message : "Upload foto gagal.";
    const denied = /access denied|forbidden|not authorized/i.test(message);
    return NextResponse.json({ error: denied ? "R2 menolak penyimpanan foto. Periksa izin API Token R2 (Object Read & Write), Account ID, endpoint, dan nama bucket." : message }, { status: denied ? 502 : 422 });
  }
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  const body = await req.json().catch(() => null) as { photoId?: string } | null;
  if (!body?.photoId) return NextResponse.json({ error: "Foto tidak dipilih." }, { status: 400 });
  const photo = await prisma.datasetPhoto.findFirst({ where: { id: body.photoId, datasetId: params.id } });
  if (!photo) return NextResponse.json({ error: "Foto tidak ditemukan." }, { status: 404 });
  await deleteR2Object(photo.objectKey);
  await prisma.datasetPhoto.delete({ where: { id: photo.id } });
  await recordActivity({ action: "DATASET_PHOTOS_UPDATED", entity: "Dataset", entityId: params.id, actorId: user.id, details: { removed: 1, filename: photo.originalName } });
  return NextResponse.json({ ok: true });
}
