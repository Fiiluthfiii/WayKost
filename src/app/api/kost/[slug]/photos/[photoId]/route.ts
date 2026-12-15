import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getR2Object } from "@/lib/r2";
import { getSession } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: { params: { slug: string; photoId: string } }) {
  // Publik hanya boleh melihat foto kost yang terbit; admin yang login juga bisa
  // melihat foto kost draf (dipakai untuk thumbnail di panel admin).
  const session = await getSession();
  const kostWhere = session?.sub ? { slug: params.slug, deletedAt: null } : { slug: params.slug, status: "TERBIT" as const, deletedAt: null };
  const photo = await prisma.kostPhoto.findFirst({ where: { id: params.photoId, kost: kostWhere }, select: { objectKey: true, originalName: true } });
  if (!photo) return NextResponse.json({ error: "Foto tidak ditemukan." }, { status: 404 });
  try {
    const object = await getR2Object(photo.objectKey);
    if (!object.Body) return NextResponse.json({ error: "Isi foto tidak tersedia." }, { status: 404 });
    return new NextResponse(Buffer.from(await object.Body.transformToByteArray()), { headers: { "Content-Type": object.ContentType ?? "image/jpeg", "Cache-Control": session?.sub ? "private, max-age=300" : "public, max-age=31536000, immutable", "Content-Disposition": `inline; filename="${photo.originalName.replace(/[^\x20-\x7e]|"/g, "_")}"` } });
  } catch (error) {
    console.error("R2 kost photo read failed", error);
    return NextResponse.json({ error: "Foto tidak dapat dimuat." }, { status: 502 });
  }
}
