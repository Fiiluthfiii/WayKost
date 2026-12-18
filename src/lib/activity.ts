import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";

/**
 * Catat satu aktivitas. Pencatatan tidak boleh menggagalkan aksi utama
 * (misalnya simpan kost), jadi error database hanya ditulis ke log server.
 */
export async function recordActivity(input: {
  action: string;
  entity: string;
  entityId?: string;
  actorId?: string | null;
  details?: Prisma.InputJsonValue;
}) {
  try {
    // Simpan juga nama & email pelaku, supaya riwayat tetap terbaca walau akunnya kelak dihapus.
    const actor = input.actorId ? await prisma.user.findUnique({ where: { id: input.actorId }, select: { name: true, email: true } }) : null;
    const base = input.details && typeof input.details === "object" && !Array.isArray(input.details) ? input.details : input.details === undefined ? {} : { value: input.details };
    const details = actor ? { ...base, actorName: actor.name, actorEmail: actor.email } : base;
    return await prisma.activityLog.create({
      data: {
        action: input.action,
        entity: input.entity,
        entityId: input.entityId,
        actorId: input.actorId ?? null,
        details: details as Prisma.InputJsonValue,
      },
    });
  } catch (error) {
    console.error("Gagal mencatat aktivitas", input.action, error);
    return null;
  }
}

/** Satu perubahan kolom: nilai lama dan nilai baru, sudah dalam bentuk yang bisa ditampilkan. */
export type FieldChange = { field: string; from: string | number | boolean | null; to: string | number | boolean | null };

type Plain = string | number | boolean | null;

function toPlain(value: unknown): Plain {
  if (value === undefined || value === null || value === "") return null;
  if (Array.isArray(value)) return value.length ? value.map(String).join(", ") : null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return value;
  return JSON.stringify(value);
}

/** Bandingkan data lama dan data baru, kembalikan hanya kolom yang benar-benar berubah. */
export function diffFields(before: Record<string, unknown>, after: Record<string, unknown>, fields: string[]): FieldChange[] {
  const changes: FieldChange[] = [];
  for (const field of fields) {
    if (!(field in after)) continue;
    const from = toPlain(before[field]);
    const to = toPlain(after[field]);
    if (from !== to) changes.push({ field, from, to });
  }
  return changes;
}
