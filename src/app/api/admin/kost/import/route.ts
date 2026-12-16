import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/kost";
import { getCurrentUser } from "@/lib/session";
import { recordActivity } from "@/lib/activity";
import { validateImport } from "@/lib/kost-import";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_BYTES = 1_000_000;

// POST { csv, commit?: boolean, status?: "DRAFT" | "TERBIT" }
// commit=false -> hanya pratinjau (tidak menulis apa pun). commit=true -> simpan baris yang valid & bukan duplikat.
export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  const body = await request.json().catch(() => null);
  const csv = typeof body?.csv === "string" ? body.csv : "";
  if (!csv.trim()) return NextResponse.json({ error: "Pilih file CSV terlebih dahulu." }, { status: 400 });
  if (csv.length > MAX_BYTES) return NextResponse.json({ error: "File terlalu besar (maks. 1 MB)." }, { status: 413 });

  const existing = await prisma.kost.findMany({ where: { deletedAt: null }, select: { nama: true, latitude: true, longitude: true } });
  const { error, rows, unknownColumns } = await validateImport(csv, existing);
  if (error) return NextResponse.json({ error }, { status: 400 });

  const ready = rows.filter((row) => row.data && !row.duplicate);
  const summary = {
    total: rows.length,
    ready: ready.length,
    duplicates: rows.filter((row) => row.duplicate).length,
    invalid: rows.filter((row) => !row.data).length,
  };

  if (!body?.commit) return NextResponse.json({ summary, unknownColumns, rows });

  if (!ready.length) return NextResponse.json({ error: "Tidak ada baris yang siap disimpan." }, { status: 400 });
  const status = body?.status === "TERBIT" ? "TERBIT" : "DRAFT";
  const stamp = Date.now().toString(36);
  const created = await prisma.$transaction(
    ready.map((row, index) => prisma.kost.create({
      data: { ...row.data!, slug: `${slugify(row.data!.nama)}-${stamp}${index.toString(36)}`, status, createdById: user.id },
      select: { id: true, nama: true, slug: true },
    })),
  );
  await recordActivity({ action: "KOST_IMPORTED", entity: "Kost", actorId: user.id, details: { count: created.length, status } }).catch(() => undefined);
  return NextResponse.json({ summary: { ...summary, saved: created.length, status }, created });
}
