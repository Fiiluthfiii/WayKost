import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/session";
import { recordActivity } from "@/lib/activity";

export async function GET() {
  try {
    await requireSuperAdmin();
    const users = await prisma.user.findMany({ orderBy: { createdAt: "desc" }, select: { id: true, name: true, email: true, institution: true, role: true, createdAt: true } });
    return NextResponse.json(users);
  } catch (e) {
    const forbidden = e instanceof Error && e.message === "FORBIDDEN";
    console.error("Failed to load administrator accounts:", e);
    return NextResponse.json({ error: forbidden ? "Khusus super admin." : "Akun belum terautentikasi atau database tidak dapat diakses." }, { status: forbidden ? 403 : 401 });
  }
}

export async function POST(req: Request) {
  let actor;
  try {
    actor = await requireSuperAdmin();
  } catch (e) {
    console.error("Authorization failed:", e);
    return NextResponse.json(
      { error: e instanceof Error && e.message === "FORBIDDEN" ? "Khusus super admin." : "Tidak diizinkan." },
      { status: e instanceof Error && e.message === "FORBIDDEN" ? 403 : 401 }
    );
  }

  const body = await req.json().catch(() => null);
  if (!body) {
    console.error("Invalid request body");
    return NextResponse.json({ error: "Request body tidak valid." }, { status: 400 });
  }

  const name = String(body?.name ?? "").trim();
  const email = String(body?.email ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");
  const institution = String(body?.institution ?? "").trim() || null;
  const role = body?.role === "SUPER_ADMIN" ? UserRole.SUPER_ADMIN : UserRole.ADMIN;

  if (!name || !/^\S+@\S+\.\S+$/.test(email) || password.length < 8) {
    console.error("Validation failed:", { name: !!name, emailValid: /^\S+@\S+\.\S+$/.test(email), passwordLength: password.length });
    return NextResponse.json({ error: "Nama, email valid, dan kata sandi minimal 8 karakter wajib diisi." }, { status: 400 });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { name, email, institution, role, passwordHash },
      select: { id: true, name: true, email: true, institution: true, role: true, createdAt: true },
    });
    await recordActivity({
      action: "USER_CREATED",
      entity: "User",
      entityId: user.id,
      actorId: actor.id,
      details: { email: user.email, role: user.role },
    });
    return NextResponse.json(user, { status: 201 });
  } catch (error) {
    console.error("Error creating user:", error);
    return NextResponse.json({ error: "Email sudah digunakan atau akun gagal dibuat." }, { status: 409 });
  }
}
