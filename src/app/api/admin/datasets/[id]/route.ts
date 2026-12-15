import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { recordActivity } from "@/lib/activity";
import { deleteR2Object } from "@/lib/r2";

// Tampilkan/sembunyikan layer, atau ubah nama/kategori/deskripsi.
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const data: { isActive?: boolean; name?: string; category?: string; description?: string | null } = {};
  if (typeof body.isActive === "boolean") data.isActive = body.isActive;
  if (typeof body.name === "string" && body.name.trim()) data.name = body.name.trim();
  if (typeof body.category === "string" && body.category.trim()) data.category = body.category.trim();
  if (typeof body.description === "string") data.description = body.description.trim() || null;
  if (!Object.keys(data).length) return NextResponse.json({ error: "Tidak ada perubahan." }, { status: 400 });

  try {
    const ds = await prisma.dataset.update({
      where: { id: params.id },
      data,
      select: { id: true, name: true, isActive: true },
    });
    await recordActivity({ action: "DATASET_UPDATED", entity: "Dataset", entityId: ds.id, actorId: user.id, details: data });
    return NextResponse.json(ds);
  } catch {
    return NextResponse.json({ error: "Dataset tidak ditemukan." }, { status: 404 });
  }
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });
  try {
    // Foto di R2 tidak ikut terhapus oleh cascade database, jadi bersihkan dulu.
    const photos = await prisma.datasetPhoto.findMany({ where: { datasetId: params.id }, select: { objectKey: true } });
    const ds = await prisma.dataset.delete({ where: { id: params.id }, select: { id: true, name: true } });
    await Promise.all(photos.map((photo) => deleteR2Object(photo.objectKey).catch(() => undefined)));
    await recordActivity({ action: "DATASET_DELETED", entity: "Dataset", entityId: ds.id, actorId: user.id, details: { name: ds.name } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Dataset tidak ditemukan." }, { status: 404 });
  }
}
