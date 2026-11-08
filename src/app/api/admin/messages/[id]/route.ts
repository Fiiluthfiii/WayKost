import { NextResponse } from "next/server";
import { MessageStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { recordActivity } from "@/lib/activity";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });
  const body = await req.json().catch(() => null);
  const status = String(body?.status ?? "");
  if (!Object.values(MessageStatus).includes(status as MessageStatus)) return NextResponse.json({ error: "Status pesan tidak valid." }, { status: 400 });
  const message = await prisma.message.update({ where: { id: params.id }, data: { status: status as MessageStatus } });
  await recordActivity({ action: "MESSAGE_STATUS_CHANGED", entity: "Message", entityId: message.id, actorId: user.id, details: { status } });
  return NextResponse.json(message);
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });
  const message = await prisma.message.delete({ where: { id: params.id } });
  await recordActivity({ action: "MESSAGE_DELETED", entity: "Message", entityId: message.id, actorId: user.id, details: { subject: message.subject } });
  return NextResponse.json({ ok: true });
}
