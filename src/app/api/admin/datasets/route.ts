import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { recordActivity } from "@/lib/activity";
import { MAX_UPLOAD_BYTES } from "@/lib/config";
import { GeoJSONError, processGeoJSON } from "@/lib/geojson";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });
  const datasets = await prisma.dataset.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true, name: true, category: true, description: true,
      featureCount: true, isActive: true, createdAt: true, legend: true,
    },
  });
  return NextResponse.json(datasets);
}

// Upload file GeoJSON -> validasi -> simpan ke database.
export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Form tidak valid." }, { status: 400 });

  const name = String(form.get("name") ?? "").trim();
  const category = String(form.get("category") ?? "BATIMETRI").trim() || "BATIMETRI";
  const description = String(form.get("description") ?? "").trim() || null;
  const color = String(form.get("color") ?? "").trim();
  const file = form.get("file");

  if (!name) return NextResponse.json({ error: "Nama layer wajib diisi." }, { status: 400 });
  if (!(file instanceof File)) return NextResponse.json({ error: "File GeoJSON wajib dipilih." }, { status: 400 });
  if (!/\.(geo)?json$/i.test(file.name)) {
    return NextResponse.json({ error: "Format file harus .geojson atau .json." }, { status: 400 });
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ error: `Ukuran file maksimum ${MAX_UPLOAD_BYTES / 1024 / 1024} MB.` }, { status: 413 });
  }

  let raw: unknown;
  try {
    raw = JSON.parse(await file.text());
  } catch {
    return NextResponse.json({ error: "Isi file bukan JSON yang valid." }, { status: 400 });
  }

  try {
    const result = processGeoJSON(raw, { color });
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Sesi admin tidak valid." }, { status: 401 });
    const ds = await prisma.dataset.create({
      data: {
        name,
        category,
        description,
        geojson: result.geojson as unknown as Prisma.InputJsonValue,
        legend: result.legend as unknown as Prisma.InputJsonValue,
        bbox: result.bbox as unknown as Prisma.InputJsonValue,
        featureCount: result.featureCount,
        uploadedById: user.id,
      },
      select: { id: true, name: true, featureCount: true },
    });
    await recordActivity({ action: "DATASET_CREATED", entity: "Dataset", entityId: ds.id, actorId: user.id, details: { name, featureCount: result.featureCount } });
    return NextResponse.json(
      { ...ds, typeCounts: result.typeCounts, sourceCrs: result.sourceCrs, warnings: result.warnings },
      { status: 201 }
    );
  } catch (e) {
    if (e instanceof GeoJSONError) return NextResponse.json({ error: e.message }, { status: 422 });
    console.error(e);
    return NextResponse.json({ error: "Gagal memproses file." }, { status: 500 });
  }
}
