import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { recordActivity } from "@/lib/activity";

export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Form tidak valid." }, { status: 400 });
  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const phone = String(form.get("phone") ?? "").trim();
  const category = String(form.get("category") ?? "Pertanyaan Umum").trim();
  const subject = String(form.get("subject") ?? "").trim();
  const body = String(form.get("body") ?? "").trim();
  if (!name || (!email && !phone) || !subject || !body) {
    return NextResponse.json({ error: "Nama, kontak, judul, dan isi pesan wajib diisi." }, { status: 400 });
  }
  if (email && !/^\S+@\S+\.\S+$/.test(email)) return NextResponse.json({ error: "Format email tidak valid." }, { status: 400 });
  if (body.length > 5000) return NextResponse.json({ error: "Isi pesan terlalu panjang." }, { status: 400 });
  if (name.length > 100 || subject.length > 150 || email.length > 120 || phone.length > 30 || category.length > 60) {
    return NextResponse.json({ error: "Nama, judul, atau kontak terlalu panjang." }, { status: 400 });
  }
  if (phone && !/^[0-9+()\s-]{6,30}$/.test(phone)) return NextResponse.json({ error: "Nomor WhatsApp hanya boleh berisi angka." }, { status: 400 });
  const message = await prisma.message.create({ data: { name, email: email || null, phone: phone || null, category, subject, body } });
  await recordActivity({ action: "MESSAGE_RECEIVED", entity: "Message", entityId: message.id, details: { subject, category, from: name } });
  return NextResponse.json({ ok: true }, { status: 201 });
}
