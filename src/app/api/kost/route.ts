import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { publicKost } from "@/lib/kost";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  const tipe = request.nextUrl.searchParams.get("tipe") as "PUTRA" | "PUTRI" | "CAMPUR" | null;
  const rows = await prisma.kost.findMany({
    where: { status: "TERBIT", deletedAt: null, ...(tipe ? { tipe } : {}), ...(q ? { OR: [{ nama: { contains: q, mode: "insensitive" } }, { alamat: { contains: q, mode: "insensitive" } }] } : {}) },
    orderBy: { createdAt: "desc" }, include: { foto: { orderBy: { sortOrder: "asc" } } },
  });
  return NextResponse.json(rows.map(publicKost));
}
