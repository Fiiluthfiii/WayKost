import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Tampilkan/sembunyikan layer, atau ubah nama/kategori/deskripsi.
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const body = await req.json().catch(() => ({}));
  const data: { isActive?: boolean; name?: string; category?: string; description?: string | null } = {};
  if (typeof body.isActive === "boolean") data.isActive = body.isActive;
  if (typeof body.name === "string" && body.name.trim()) data.name = body.name.trim();
  if (typeof body.category === "string" && body.category.trim()) data.category = body.category.trim();
  if (typeof body.description === "string") data.description = body.description.trim() || null;
  if (!Object.keys(data).length) return NextResponse.json({ error: "Tidak ada perubahan." }, { status: 400 });

  try {
    const ds = await prisma.dataset.update({
      where: { id: params.id },
      data,
      select: { id: true, name: true, isActive: true },
    });
    return NextResponse.json(ds);
  } catch {
    return NextResponse.json({ error: "Dataset tidak ditemukan." }, { status: 404 });
  }
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  try {
    await prisma.dataset.delete({ where: { id: params.id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Dataset tidak ditemukan." }, { status: 404 });
  }
}
