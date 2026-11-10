export const DEFAULT_CATEGORIES = ["Pantai", "Dermaga", "Pulau", "Kantor Desa", "Air Terjun"] as const;
export type DefaultCategory = (typeof DEFAULT_CATEGORIES)[number];
export type CategoryIconKey = "beach" | "pier" | "island" | "village-office" | "waterfall";

const ICON_BY_CATEGORY: Record<string, CategoryIconKey> = {
  pantai: "beach", dermaga: "pier", pulau: "island", "kantor desa": "village-office", "air terjun": "waterfall",
};

export function categoryIconKey(category: string | null | undefined): CategoryIconKey | null {
  return ICON_BY_CATEGORY[category?.trim().toLocaleLowerCase("id-ID") ?? ""] ?? null;
}
