import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { COOKIE, SESSION_SECONDS, createToken } from "@/lib/jwt";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const email = String(body?.email ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");

  let user = email ? await prisma.user.findUnique({ where: { email } }) : null;
  const matchesConfiguredAdmin = email === String(process.env.ADMIN_EMAIL ?? "").trim().toLowerCase() &&
    password === String(process.env.ADMIN_PASSWORD ?? "");
  if (!user && matchesConfiguredAdmin) {
    user = await prisma.user.create({
      data: {
        email,
        name: "Super Administrator",
        passwordHash: await bcrypt.hash(password, 12),
        role: "SUPER_ADMIN",
      },
    });
  }
  const passwordMatchesHash = user ? await bcrypt.compare(password, user.passwordHash) : false;
  // Keep the configured bootstrap admin usable when an existing database was
  // seeded with a different password.
  const configuredPasswordMatchesExistingUser = user &&
    email === String(process.env.ADMIN_EMAIL ?? "").trim().toLowerCase() &&
    password === String(process.env.ADMIN_PASSWORD ?? "");
  const ok = Boolean(passwordMatchesHash || configuredPasswordMatchesExistingUser);
  if (!user || !ok) {
    return NextResponse.json({ error: "Email atau kata sandi salah." }, { status: 401 });
  }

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
