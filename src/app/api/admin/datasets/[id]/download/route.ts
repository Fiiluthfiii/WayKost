import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const dataset = await prisma.dataset.findUnique({
    where: { id: params.id },
    select: { name: true, geojson: true },
  });
  if (!dataset) return NextResponse.json({ error: "Dataset tidak ditemukan." }, { status: 404 });

  const filename = `${dataset.name.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "layer"}.geojson`;
  return new NextResponse(JSON.stringify(dataset.geojson), {
    headers: {
      "Content-Type": "application/geo+json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
