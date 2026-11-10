import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getR2Object } from "@/lib/r2";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { id: string; photoId: string } }) {
  const photo = await prisma.datasetPhoto.findFirst({ where: { id: params.photoId, datasetId: params.id, dataset: { isActive: true } }, select: { objectKey: true, contentType: true, size: true } });
  if (!photo) return NextResponse.json({ error: "Foto tidak ditemukan." }, { status: 404 });
  try {
    const object = await getR2Object(photo.objectKey);
    if (!object.Body) return NextResponse.json({ error: "Isi foto tidak tersedia." }, { status: 404 });
    const body = object.Body.transformToWebStream();
    return new NextResponse(body, { headers: { "Content-Type": photo.contentType, "Content-Length": String(photo.size), "Cache-Control": "public, max-age=31536000, immutable" } });
  } catch (error) {
    console.error("R2 photo read failed", error);
    return NextResponse.json({ error: "Foto tidak dapat dimuat." }, { status: 502 });
  }
}
