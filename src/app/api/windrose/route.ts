import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function enlargeWindroseText(svg: string) {
  return svg
    .replace(/\bviewBox\s*=\s*(['"])[^'"]*\1/i, 'viewBox="25 100 1278 1150"')
    .replace(/font-size\s*=\s*"[\d.]+"/gi, 'font-size="48"')
    .replace(/font-size\s*:\s*[\d.]+(px)?/gi, 'font-size:48px');
}

export async function GET(request: Request) {
  const month = Number(new URL(request.url).searchParams.get("month") ?? "1");
  if (!Number.isInteger(month) || month < 1 || month > 12) return NextResponse.json({ error: "Bulan tidak valid." }, { status: 400 });
  const [row] = await prisma.$queryRaw<Array<{ month: number; svgContent: string; dominantDirection: string; dominantFrequency: string; calm: string; season: string; waveHeight: string; period: string }>>`
    SELECT "month", "svgContent", "dominantDirection", "dominantFrequency", "calm", "season", "waveHeight", "period"
    FROM "Windrose" WHERE "month" = ${month} LIMIT 1
  `;
  if (!row) return NextResponse.json({ error: "Data windrose untuk bulan tersebut belum tersedia." }, { status: 404 });
  if (new URL(request.url).searchParams.get("format") === "svg") {
    return new NextResponse(enlargeWindroseText(row.svgContent), { headers: { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "no-store", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'" } });
  }
  return NextResponse.json({ month: row.month, dominantDirection: row.dominantDirection, dominantFrequency: row.dominantFrequency, calm: row.calm, season: row.season, waveHeight: row.waveHeight, period: row.period, svgUrl: `/api/windrose?month=${row.month}&format=svg` });
}
