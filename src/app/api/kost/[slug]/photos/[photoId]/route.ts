import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getR2Object } from "@/lib/r2";

export const runtime = "nodejs";
export async function GET(_: Request, { params }: { params: { slug: string; photoId: string } }) {
  const photo = await prisma.kostPhoto.findFirst({ where: { id: params.photoId, kost: { slug: params.slug, status: "TERBIT", deletedAt: null } }, select: { objectKey: true, originalName: true } });
  if (!photo) return NextResponse.json({ error: "Foto tidak ditemukan." }, { status: 404 });
  const object = await getR2Object(photo.objectKey);
  if (!object.Body) return NextResponse.json({ error: "Isi foto tidak tersedia." }, { status: 404 });
  return new NextResponse(Buffer.from(await object.Body.transformToByteArray()), { headers: { "Content-Type": object.ContentType ?? "image/jpeg", "Cache-Control": "public, max-age=31536000, immutable", "Content-Disposition": `inline; filename="${photo.originalName.replace(/"/g, "")}"` } });
}
