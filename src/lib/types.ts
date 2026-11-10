export type GeomKind = "point" | "line" | "polygon";

export const KIND_ORDER: GeomKind[] = ["point", "line", "polygon"];
export const KIND_LABEL: Record<GeomKind, string> = {
  point: "Titik",
  line: "Garis",
  polygon: "Poligon",
};

export type LegendItem = {
  label: string;
  color: string;
  status?: string;
  /** Jenis geometri. Data lama (sebelum ada fitur titik/garis) dianggap poligon. */
  kind?: GeomKind;
};

export type DatasetMeta = {
  id: string;
  name: string;
  category: string;
  description: string | null;
  featureCount: number;
  bbox: [number, number, number, number] | null;
  legend: LegendItem[];
  photos?: string[];
  depthStats?: { min: number; max: number; contours: number; values: number[] } | null;
};

/** Jenis geometri yang ada di sebuah layer, diurutkan titik → garis → poligon. */
export function kindsOf(legend: LegendItem[] | null | undefined): GeomKind[] {
  const set = new Set<GeomKind>();
  for (const l of legend ?? []) set.add(l.kind ?? "polygon");
  if (set.size === 0) set.add("polygon");
  return KIND_ORDER.filter((k) => set.has(k));
}
