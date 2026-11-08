import { cookies } from "next/headers";
import { COOKIE, verifyToken } from "./jwt";
import { prisma } from "./prisma";

// Dipakai di server component / route handler.
export async function getSession() {
  const token = cookies().get(COOKIE)?.value;
  return token ? verifyToken(token) : null;
}

export async function getCurrentUser() {
  const session = await getSession();
  if (!session?.sub) return null;
  return prisma.user.findUnique({
    where: { id: session.sub },
    select: { id: true, email: true, name: true, role: true },
  });
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHORIZED");
  return user;
}

export async function requireSuperAdmin() {
  const user = await requireUser();
  if (user.role !== "SUPER_ADMIN") throw new Error("FORBIDDEN");
  return user;
}
