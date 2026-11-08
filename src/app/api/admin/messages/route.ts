import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });
  const messages = await prisma.message.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
  return NextResponse.json(messages);
}
