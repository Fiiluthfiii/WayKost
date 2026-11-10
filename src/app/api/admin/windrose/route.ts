import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { recordActivity } from "@/lib/activity";

export const dynamic = "force-dynamic";
const MAX_SVG_BYTES = 5 * 1024 * 1024;

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Permintaan gagal diproses.";
}

export async function GET() {
  try {
    const session = await getSession();
    if (!session?.sub) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });
    const rows = await prisma.$queryRaw<Array<{ id: string; month: number; dominantDirection: string; dominantFrequency: string; calm: string; season: string; waveHeight: string; period: string; updatedAt: Date }>>`
      SELECT "id", "month", "dominantDirection", "dominantFrequency", "calm", "season", "waveHeight", "period", "updatedAt"
      FROM "Windrose" ORDER BY "month" ASC
    `;
    return NextResponse.json(rows);
  } catch (error) {
    return NextResponse.json({ error: errorMessage(error) }, { status: errorMessage(error) === "FORBIDDEN" ? 403 : 401 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session?.sub) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });
    const form = await request.formData();
    const month = Number(form.get("month"));
    const svg = form.get("svg");
    const values = {
      dominantDirection: String(form.get("dominantDirection") ?? "").trim(),
      dominantFrequency: String(form.get("dominantFrequency") ?? "").trim(),
      calm: String(form.get("calm") ?? "").trim(),
      season: String(form.get("season") ?? "").trim(),
      waveHeight: String(form.get("waveHeight") ?? "").trim(),
      period: String(form.get("period") ?? "").trim(),
    };
    if (!Number.isInteger(month) || month < 1 || month > 12) return NextResponse.json({ error: "Bulan harus bernilai 1 sampai 12." }, { status: 400 });
    if (Object.values(values).some((value) => !value)) return NextResponse.json({ error: "Semua data angin wajib diisi." }, { status: 400 });
    let svgContent = "";
    if (svg instanceof File && svg.size > 0) {
      if (!svg.name.toLowerCase().endsWith(".svg")) return NextResponse.json({ error: "File windrose harus berformat SVG." }, { status: 400 });
      if (svg.size > MAX_SVG_BYTES) return NextResponse.json({ error: "Ukuran SVG maksimum 5 MB." }, { status: 413 });
      svgContent = await svg.text();
    } else {
      const existing = await prisma.$queryRaw<Array<{ svgContent: string }>>`SELECT "svgContent" FROM "Windrose" WHERE "month" = ${month} LIMIT 1`;
      if (!existing[0]) return NextResponse.json({ error: "File SVG wajib diunggah untuk bulan baru." }, { status: 400 });
      svgContent = existing[0].svgContent;
    }
    if (!/<svg[\s>]/i.test(svgContent)) return NextResponse.json({ error: "Isi file bukan SVG yang valid." }, { status: 422 });
    if (/<script|<foreignObject|on[a-z]+\s*=|javascript:/i.test(svgContent)) return NextResponse.json({ error: "SVG mengandung elemen atau atribut yang tidak diizinkan." }, { status: 422 });
    const id = crypto.randomUUID();
    const [row] = await prisma.$queryRaw<Array<{ id: string; month: number }>>`
      INSERT INTO "Windrose" ("id", "month", "svgContent", "dominantDirection", "dominantFrequency", "calm", "season", "waveHeight", "period", "uploadedById", "createdAt", "updatedAt")
      VALUES (${id}, ${month}, ${svgContent}, ${values.dominantDirection}, ${values.dominantFrequency}, ${values.calm}, ${values.season}, ${values.waveHeight}, ${values.period}, ${session.sub}, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      ON CONFLICT ("month") DO UPDATE SET "svgContent" = EXCLUDED."svgContent", "dominantDirection" = EXCLUDED."dominantDirection", "dominantFrequency" = EXCLUDED."dominantFrequency", "calm" = EXCLUDED."calm", "season" = EXCLUDED."season", "waveHeight" = EXCLUDED."waveHeight", "period" = EXCLUDED."period", "uploadedById" = EXCLUDED."uploadedById", "updatedAt" = CURRENT_TIMESTAMP
      RETURNING "id", "month"
    `;
    await recordActivity({ action: "WINDROSE_UPSERTED", entity: "Windrose", entityId: row.id, actorId: session.sub, details: { month } });
    return NextResponse.json(row, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: errorMessage(error) }, { status: errorMessage(error) === "FORBIDDEN" ? 403 : 500 });
  }
}
