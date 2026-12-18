import { NextResponse } from "next/server";
import type { MessageStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { recordActivity } from "@/lib/activity";

const STATUSES: MessageStatus[] = ["UNREAD", "READ", "REPLIED", "ARCHIVED"];

/** Ubah status pesan: belum dibaca, sudah dibaca, sudah dibalas, atau diarsipkan. */
export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  const body = await request.json().catch(() => null);
  const status = body?.status as MessageStatus;
  if (!STATUSES.includes(status)) return NextResponse.json({ error: "Status pesan tidak valid." }, { status: 400 });

  const existing = await prisma.message.findUnique({ where: { id: params.id }, select: { id: true, status: true, subject: true, name: true } });
  if (!existing) return NextResponse.json({ error: "Pesan tidak ditemukan." }, { status: 404 });
  if (existing.status === status) return NextResponse.json({ ok: true, status });

  await prisma.message.update({ where: { id: existing.id }, data: { status } });
  // Membuka pesan (UNREAD → READ) terjadi otomatis, jadi tidak dicatat agar log tetap berisi tindakan yang disengaja.
  if (!(existing.status === "UNREAD" && status === "READ" && body?.auto === true)) {
    await recordActivity({
      action: "MESSAGE_STATUS",
      entity: "Message",
      entityId: existing.id,
      actorId: user.id,
      details: { subject: existing.subject, from: existing.name, changes: [{ field: "status", from: existing.status, to: status }] },
    });
  }
  return NextResponse.json({ ok: true, status });
}

/** Hapus pesan secara permanen. */
export async function DELETE(_request: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sesi admin tidak valid." }, { status: 401 });
  const existing = await prisma.message.findUnique({ where: { id: params.id }, select: { id: true, subject: true, name: true } });
  if (!existing) return NextResponse.json({ error: "Pesan tidak ditemukan." }, { status: 404 });
  await prisma.message.delete({ where: { id: existing.id } });
  await recordActivity({ action: "MESSAGE_DELETED", entity: "Message", entityId: existing.id, actorId: user.id, details: { subject: existing.subject, from: existing.name } });
  return NextResponse.json({ ok: true });
}
