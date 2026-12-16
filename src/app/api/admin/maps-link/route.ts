import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { coordinatesFromInput } from "@/lib/maps-link";

export const dynamic = "force-dynamic";

// Membaca koordinat dari link Google Maps yang ditempel operator (termasuk link pendek maps.app.goo.gl).
export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  const body = await request.json().catch(() => null);
  const input = String(body?.input ?? "").trim().slice(0, 2000);
  if (!input) return NextResponse.json({ error: "Tempel link Google Maps atau koordinat." }, { status: 400 });
  const result = await coordinatesFromInput(input);
  if (!result) {
    return NextResponse.json({ error: "Koordinat tidak ditemukan di link itu. Di Google Maps, tekan lama titik kost lalu salin angka koordinatnya, atau bagikan link tempatnya." }, { status: 422 });
  }
  return NextResponse.json(result);
}
