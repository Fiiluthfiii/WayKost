import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// GeoJSON satu layer. Hanya layer yang dipublikasikan yang bisa diakses publik.
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const ds = await prisma.dataset.findFirst({
    where: { id: params.id, isActive: true },
    select: { geojson: true },
  });
  if (!ds) return NextResponse.json({ error: "Dataset tidak ditemukan." }, { status: 404 });
  return NextResponse.json(ds.geojson, {
    headers: { "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600" },
  });
}
