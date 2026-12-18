import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { COOKIE, SESSION_SECONDS, createToken } from "@/lib/jwt";
import { recordActivity } from "@/lib/activity";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const email = String(body?.email ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");

  if (!email || !password) {
    return NextResponse.json({ error: "Email dan kata sandi wajib diisi." }, { status: 400 });
  }

  const configuredEmail = String(process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  const configuredPassword = String(process.env.ADMIN_PASSWORD ?? "");
  // Akun bootstrap hanya berlaku jika kedua variabel env benar-benar diisi;
  // tanpa ini, email & sandi kosong akan dianggap cocok dengan env yang kosong.
  const matchesConfiguredAdmin = Boolean(configuredEmail && configuredPassword) &&
    email === configuredEmail && password === configuredPassword;

  let user = await prisma.user.findUnique({ where: { email } });
  if (!user && matchesConfiguredAdmin) {
    user = await prisma.user.create({
      data: {
        email,
        name: "Administrator WayKost",
        passwordHash: await bcrypt.hash(password, 12),
        role: "ADMIN",
      },
    });
  }
  const passwordMatchesHash = user ? await bcrypt.compare(password, user.passwordHash) : false;
  // Keep the configured bootstrap admin usable when an existing database was
  // seeded with a different password.
  const configuredPasswordMatchesExistingUser = user && matchesConfiguredAdmin;
  const ok = Boolean(passwordMatchesHash || configuredPasswordMatchesExistingUser);
  if (!user || !ok) {
    return NextResponse.json({ error: "Email atau kata sandi salah." }, { status: 401 });
  }

  await recordActivity({ action: "USER_LOGIN", entity: "User", entityId: user.id, actorId: user.id, details: { email: user.email } });
  const res = NextResponse.json({ ok: true, role: user.role });
  res.cookies.set(COOKIE, await createToken(user.id, user.email, user.role), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
  return res;
}
