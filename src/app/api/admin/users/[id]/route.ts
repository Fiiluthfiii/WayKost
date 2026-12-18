import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export async function DELETE(_req: Request, { params }: { params: { id: string } }) { let actor; try { actor = await requireUser(); } catch { return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 }); } if (params.id === actor.id) return NextResponse.json({ error: "Akun yang sedang digunakan tidak dapat dihapus." }, { status: 400 }); try { const user = await prisma.user.delete({ where: { id: params.id }, select: { id: true, email: true, name: true } }); await prisma.activityLog.create({ data: { action: "USER_DELETED", entity: "User", entityId: user.id, actorId: actor.id, details: { email: user.email, name: user.name, actorName: actor.name, actorEmail: actor.email } } }); return NextResponse.json({ ok: true }); } catch { return NextResponse.json({ error: "Akun tidak ditemukan." }, { status: 404 }); } }
