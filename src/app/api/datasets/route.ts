import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// Daftar layer yang dipublikasikan (tanpa geojson, supaya ringan).
export async function GET() {
  const datasets = await prisma.dataset.findMany({
    where: { isActive: true },
    orderBy: { createdAt: "asc" },
    select: {
      id: true, name: true, category: true, description: true,
      featureCount: true, bbox: true, legend: true, createdAt: true,
    },
  });
  return NextResponse.json(datasets);
}
