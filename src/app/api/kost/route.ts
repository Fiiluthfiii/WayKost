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
  // Ambil periode dengan SQL langsung agar tetap terbaca ketika server masih
  // memakai Prisma Client lama yang belum diregenerasi setelah migrasi.
  const periods = await prisma.$queryRaw<Array<{ id: string; periodeSewa: string }>>`
    SELECT "id", "periodeSewa"::text AS "periodeSewa"
    FROM "Kost"
    WHERE "status" = 'TERBIT' AND "deletedAt" IS NULL
  `;
  const periodById = new Map(periods.map((row) => [row.id, row.periodeSewa]));
  return NextResponse.json(rows.map((row) => ({ ...publicKost(row), periodeSewa: periodById.get(row.id) === "TAHUNAN" ? "TAHUNAN" : "BULANAN" })));
}
