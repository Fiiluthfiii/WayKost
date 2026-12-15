import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { publicKost, validType } from "@/lib/kost";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  const tipeParam = request.nextUrl.searchParams.get("tipe");
  const tipe = validType(tipeParam) ? tipeParam : null;
  const rows = await prisma.kost.findMany({
    where: { status: "TERBIT", deletedAt: null, ...(tipe ? { tipe } : {}), ...(q ? { OR: [{ nama: { contains: q, mode: "insensitive" } }, { alamat: { contains: q, mode: "insensitive" } }] } : {}) },
    orderBy: { createdAt: "desc" }, include: { foto: { orderBy: { sortOrder: "asc" } } },
  });
  return NextResponse.json(rows.map((row) => publicKost(row)));
}
