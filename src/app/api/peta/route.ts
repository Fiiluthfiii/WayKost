import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const rows = await prisma.kost.findMany({ where: { status: "TERBIT", deletedAt: null }, select: { id: true, slug: true, nama: true, alamat: true, latitude: true, longitude: true, tipe: true, hargaMin: true, hargaMax: true, kamarTersedia: true } });
  return NextResponse.json({ type: "FeatureCollection", features: rows.map((k) => ({ type: "Feature", geometry: { type: "Point", coordinates: [k.longitude, k.latitude] }, properties: k })) });
}
