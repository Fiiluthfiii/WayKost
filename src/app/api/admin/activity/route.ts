import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });
  const logs = await prisma.activityLog.findMany({ where: user.role === "ADMIN" ? { actor: { role: "ADMIN" } } : undefined, orderBy: { createdAt: "desc" }, take: 200, include: { actor: { select: { name: true, email: true, role: true } } } });
  return NextResponse.json(logs);
}
