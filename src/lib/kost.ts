import { TipeKost } from "@prisma/client";

export const KOST_TYPES = ["PUTRA", "PUTRI", "CAMPUR"] as const;
export type KostType = (typeof KOST_TYPES)[number];

export function slugify(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 80) || "kost";
}

export function validType(value: unknown): value is TipeKost {
  return typeof value === "string" && KOST_TYPES.includes(value as KostType);
}

export function publicKost<T extends { namaPemilik?: string | null; kontak?: string | null; tampilkanKontak: boolean; catatanInternal?: string | null }>(kost: T) {
  const { catatanInternal: _internal, ...safe } = kost;
  return safe.tampilkanKontak ? safe : { ...safe, namaPemilik: null, kontak: null };
}
