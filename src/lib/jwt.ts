import { SignJWT, jwtVerify } from "jose";

export const COOKIE = "waykost_session";
export const SESSION_SECONDS = 60 * 60 * 8; // 8 jam

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("AUTH_SECRET belum diisi (minimal 32 karakter).");
  return new TextEncoder().encode(s);
}

export async function createToken(userId: string, email: string, role: "ADMIN" | "SUPER_ADMIN") {
  return new SignJWT({ email, role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_SECONDS}s`)
    .sign(secret());
}

export async function verifyToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload as { sub: string; email: string; role?: "ADMIN" | "SUPER_ADMIN" };
  } catch {
    return null;
  }
}
