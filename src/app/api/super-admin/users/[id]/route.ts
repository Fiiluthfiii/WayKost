import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/session";
import { recordActivity } from "@/lib/activity";

async function actorOrError() { try { return { actor: await requireSuperAdmin() }; } catch (e) { return { error: e instanceof Error && e.message === "FORBIDDEN" ? "Khusus super admin." : "Tidak diizinkan.", status: e instanceof Error && e.message === "FORBIDDEN" ? 403 : 401 }; } }

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const access = await actorOrError(); if (access.error) return NextResponse.json({ error: access.error }, { status: access.status });
  const body = await req.json().catch(() => null); const data: { name?: string; institution?: string | null; role?: UserRole; passwordHash?: string } = {};
  if (typeof body?.name === "string" && body.name.trim()) data.name = body.name.trim();
  if (typeof body?.institution === "string") data.institution = body.institution.trim() || null;
  if (body?.role === "ADMIN" || body?.role === "SUPER_ADMIN") data.role = body.role;
  if (typeof body?.password === "string" && body.password.length >= 8) data.passwordHash = await bcrypt.hash(body.password, 12);
  if (!Object.keys(data).length) return NextResponse.json({ error: "Tidak ada perubahan valid." }, { status: 400 });
  if (params.id === access.actor!.id && data.role === "ADMIN") return NextResponse.json({ error: "Anda tidak dapat menurunkan role akun sendiri." }, { status: 400 });
  try { const user = await prisma.user.update({ where: { id: params.id }, data, select: { id: true, name: true, email: true, institution: true, role: true, createdAt: true } }); await recordActivity({ action: "USER_UPDATED", entity: "User", entityId: user.id, actorId: access.actor!.id, details: { role: user.role } }); return NextResponse.json(user); } catch { return NextResponse.json({ error: "Akun tidak ditemukan." }, { status: 404 }); }
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const access = await actorOrError(); if (access.error) return NextResponse.json({ error: access.error }, { status: access.status });
  if (params.id === access.actor!.id) return NextResponse.json({ error: "Akun yang sedang digunakan tidak dapat dihapus." }, { status: 400 });
  try { const user = await prisma.user.delete({ where: { id: params.id }, select: { id: true, email: true } }); await recordActivity({ action: "USER_DELETED", entity: "User", entityId: user.id, actorId: access.actor!.id, details: { email: user.email } }); return NextResponse.json({ ok: true }); } catch { return NextResponse.json({ error: "Akun tidak ditemukan." }, { status: 404 }); }
}
