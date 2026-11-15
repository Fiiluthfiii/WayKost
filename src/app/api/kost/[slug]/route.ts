import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { publicKost } from "@/lib/kost";

export async function GET(_: Request, { params }: { params: { slug: string } }) {
  const kost = await prisma.kost.findFirst({ where: { slug: params.slug, status: "TERBIT", deletedAt: null }, include: { foto: { orderBy: { sortOrder: "asc" } } } });
  if (!kost) return NextResponse.json({ error: "Kost tidak ditemukan." }, { status: 404 });
  return NextResponse.json(publicKost(kost));
}
