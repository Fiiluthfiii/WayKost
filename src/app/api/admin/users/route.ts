import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export async function GET() { try { await requireUser(); const users = await prisma.user.findMany({ orderBy: { createdAt: "desc" }, select: { id: true, name: true, email: true, institution: true, createdAt: true } }); return NextResponse.json(users); } catch { return NextResponse.json({ error: "Akun belum terautentikasi atau database tidak dapat diakses." }, { status: 401 }); } }

export async function POST(req: Request) {
  let actor; try { actor = await requireUser(); } catch { return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 }); }
  const body = await req.json().catch(() => null); const name = String(body?.name ?? "").trim(); const email = String(body?.email ?? "").trim().toLowerCase(); const password = String(body?.password ?? ""); const institution = String(body?.institution ?? "").trim() || null;
  if (!name || !/^\S+@\S+\.\S+$/.test(email) || password.length < 8) return NextResponse.json({ error: "Nama, email valid, dan kata sandi minimal 8 karakter wajib diisi." }, { status: 400 });
  try { const user = await prisma.$transaction(async (tx) => { const created = await tx.user.create({ data: { name, email, institution, role: "ADMIN", passwordHash: await bcrypt.hash(password, 12) }, select: { id: true, name: true, email: true, institution: true, createdAt: true } }); await tx.activityLog.create({ data: { action: "USER_CREATED", entity: "User", entityId: created.id, actorId: actor.id, details: { email: created.email, name: created.name, actorName: actor.name, actorEmail: actor.email } } }); return created; }); return NextResponse.json(user, { status: 201 }); } catch (error) { const code = typeof error === "object" && error !== null && "code" in error ? String(error.code) : ""; return NextResponse.json({ error: code === "P2002" ? "Email sudah digunakan. Gunakan email lain." : "Akun gagal disimpan." }, { status: code === "P2002" ? 409 : 500 }); }
}
