import proj4 from "proj4";
import polygonClipping from "polygon-clipping";
import {
  DEFAULT_COLOR,
  DEFAULT_LINE_COLOR,
  DEFAULT_POINT_COLOR,
  DEPTH_RAMP,
  MAX_FEATURES,
  STATUS_RULES,
} from "./config";
import { KIND_ORDER } from "./types";
import type { GeomKind, LegendItem } from "./types";

export class GeoJSONError extends Error {}

type Pos = number[];
type Bbox = [number, number, number, number];
type AnyCoords = any; // bentuk koordinat bergantung pada jenis geometri

export type ProcessedFeature = {
  type: "Feature";
  properties: Record<string, any>;
  geometry: {
    type: "MultiPoint" | "MultiLineString" | "MultiPolygon";
    coordinates: AnyCoords;
  };
};

export type ProcessResult = {
  geojson: { type: "FeatureCollection"; features: ProcessedFeature[] };
  featureCount: number;
  typeCounts: Record<GeomKind, number>;
  bbox: Bbox;
  legend: LegendItem[];
  warnings: string[];
  sourceCrs: string;
};

export type ProcessOptions = {
  /** Warna pin/garis (#rrggbb) untuk fitur yang tidak punya warna sendiri. */
  color?: string;
};

const round6 = (n: number) => Math.round(n * 1e6) / 1e6;
const fmt = (n: number) => String(n).replace(".", ",");

const KIND_LEGEND_LABEL: Record<GeomKind, string> = {
  point: "Titik lokasi",
  line: "Jalur / garis",
  polygon: "Area / poligon",
};

const MULTI_TYPE: Record<GeomKind, ProcessedFeature["geometry"]["type"]> = {
  point: "MultiPoint",
  line: "MultiLineString",
  polygon: "MultiPolygon",
};

/** Terima "#rgb" atau "#rrggbb" dan kembalikan "#rrggbb" huruf kecil; selain itu null. */
export function normalizeColor(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(s)) return s;
  const m = s.match(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/);
  return m ? `#${m[1]}${m[1]}${m[2]}${m[2]}${m[3]}${m[3]}` : null;
}

// ---------- Pembersihan geometri mentah ----------

const isPos = (p: any): p is Pos =>
  Array.isArray(p) && p.length >= 2 && Number.isFinite(p[0]) && Number.isFinite(p[1]);

const cleanLine = (l: any): Pos[] => (Array.isArray(l) ? l.filter(isPos) : []);

function cleanPoly(p: any): Pos[][] {
  if (!Array.isArray(p)) return [];
  const rings = p.map(cleanLine);
  if (!rings[0] || rings[0].length < 4) return []; // cincin luar wajib valid
  return rings.filter((r) => r.length >= 4);
}

type Raw = { kind: GeomKind; coords: AnyCoords };

/** Ubah satu geometri GeoJSON menjadi daftar bentuk "multi" bersih. GeometryCollection diratakan. */
function extract(g: any, level = 0): Raw[] {
  if (!g || typeof g !== "object" || level > 4) return [];
  const arr = (v: any): any[] => (Array.isArray(v) ? v : []);
  switch (g.type) {
    case "Point":
      return isPos(g.coordinates) ? [{ kind: "point", coords: [g.coordinates] }] : [];
    case "MultiPoint": {
      const c = arr(g.coordinates).filter(isPos);
      return c.length ? [{ kind: "point", coords: c }] : [];
    }
    case "LineString": {
      const l = cleanLine(g.coordinates);
      return l.length >= 2 ? [{ kind: "line", coords: [l] }] : [];
    }
    case "MultiLineString": {
      const ls = arr(g.coordinates).map(cleanLine).filter((l) => l.length >= 2);
      return ls.length ? [{ kind: "line", coords: ls }] : [];
    }
    case "Polygon": {
      const p = cleanPoly(g.coordinates);
      return p.length ? [{ kind: "polygon", coords: [p] }] : [];
    }
    case "MultiPolygon": {
      const ps = arr(g.coordinates).map(cleanPoly).filter((p) => p.length);
      return ps.length ? [{ kind: "polygon", coords: ps }] : [];
    }
    case "GeometryCollection":
      return arr(g.geometries).flatMap((x) => extract(x, level + 1));
    default:
      return [];
  }
}

function forEachPos(kind: GeomKind, coords: AnyCoords, cb: (p: Pos) => void) {
  if (kind === "point") for (const p of coords) cb(p);
  else if (kind === "line") for (const l of coords) for (const p of l) cb(p);
  else for (const poly of coords) for (const r of poly) for (const p of r) cb(p);
}

function mapPos(kind: GeomKind, coords: AnyCoords, fn: (p: Pos) => Pos): AnyCoords {
  if (kind === "point") return coords.map(fn);
  if (kind === "line") return coords.map((l: Pos[]) => l.map(fn));
  return coords.map((poly: Pos[][]) => poly.map((r) => r.map(fn)));
}

// ---------- CRS ----------

function declaredEpsg(raw: any): number | null {
  const name = raw?.crs?.properties?.name;
  if (typeof name !== "string") return null;
  if (/CRS84/i.test(name)) return 4326;
  const m = name.match(/EPSG:{1,2}(\d{4,5})/i);
  return m ? Number(m[1]) : null;
}

function makeConverter(epsg: number): (p: Pos) => Pos {
  let def: string;
  if (epsg >= 32601 && epsg <= 32660) {
    def = `+proj=utm +zone=${epsg - 32600} +datum=WGS84 +units=m +no_defs`;
  } else if (epsg >= 32701 && epsg <= 32760) {
    def = `+proj=utm +zone=${epsg - 32700} +south +datum=WGS84 +units=m +no_defs`;
  } else if (epsg === 3857) {
    def = "EPSG:3857";
  } else {
    throw new GeoJSONError(
      `CRS EPSG:${epsg} belum didukung. Ekspor ulang file ke EPSG:4326 (WGS84) lalu upload lagi.`
    );
  }
  const t = proj4(def, "EPSG:4326");
  return (p) => t.forward([p[0], p[1]]);
}

// ---------- Atribut ----------

function parseDepth(props: Record<string, any>): [number, number] | null {
  const num = (v: unknown) =>
    typeof v === "number"
      ? v
      : typeof v === "string" && v.trim() !== ""
      ? Number(v.trim().replace(",", "."))
      : NaN;
  const a = num(props.depth_min);
  const b = num(props.depth_max);
  if (Number.isFinite(a) && Number.isFinite(b)) return [a, b];
  const raw = props.KEDALAMAN ?? props.kedalaman ?? props.KLASIFIKAS ?? props.klasifikas;
  if (typeof raw === "string") {
    // Mendukung format seperti "23,53 - 26,21 meter" dari ekspor ArcGIS/QGIS.
    const m = raw.match(/(\d+(?:[.,]\d+)?)[^\d]+(\d+(?:[.,]\d+)?)/);
    if (m) return [num(m[1]), num(m[2])];
  }
  return null;
}

function featureColor(props: Record<string, any>): string | null {
  // Beberapa exporter GeoJSON memakai "fill" atau "status_color", bukan "color".
  return normalizeColor(props.color) ?? normalizeColor(props.fill) ?? normalizeColor(props.status_color);
}

const NAME_KEYS = ["nama", "name", "judul", "title", "namobj", "nama_objek", "nm_objek"];

/** Cari nama tampilan fitur dari atribut umum (nama, name, judul, ...). */
function pickName(props: Record<string, any>): string | null {
  const lower = new Map<string, any>();
  for (const [k, v] of Object.entries(props)) lower.set(k.toLowerCase(), v);
  for (const key of NAME_KEYS) {
    const v = lower.get(key);
    if ((typeof v === "string" || typeof v === "number") && String(v).trim()) {
      return String(v).trim().slice(0, 120);
    }
  }
  return null;
}

/** Panjang garis dalam meter (haversine), untuk ditampilkan di popup. */
function lengthMeters(lines: Pos[][]): number {
  const R = 6371008.8;
  const rad = Math.PI / 180;
  let total = 0;
  for (const l of lines) {
    for (let i = 1; i < l.length; i++) {
      const [x1, y1] = l[i - 1];
      const [x2, y2] = l[i];
      const dLat = (y2 - y1) * rad;
      const dLon = (x2 - x1) * rad;
      const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(y1 * rad) * Math.cos(y2 * rad) * Math.sin(dLon / 2) ** 2;
      total += 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
    }
  }
  return total;
}

function asCollection(raw: any): { features: any[]; crs?: any } | null {
  if (!raw || typeof raw !== "object") return null;
  if (raw.type === "FeatureCollection" && Array.isArray(raw.features)) return raw;
  if (raw.type === "Feature") return { features: [raw], crs: raw.crs };
  if (
    typeof raw.type === "string" &&
    /^(Multi)?(Point|LineString|Polygon)$|^GeometryCollection$/.test(raw.type)
  ) {
    return { features: [{ type: "Feature", properties: {}, geometry: raw }], crs: raw.crs };
  }
  return null;
}

type Item = {
  props: Record<string, any>;
  kind: GeomKind;
  coords: AnyCoords;
  depth: [number, number] | null;
};

/**
 * Validasi + normalisasi GeoJSON hasil upload admin:
 * - mendukung Point, LineString, Polygon beserta versi Multi dan GeometryCollection
 * - menerima FeatureCollection, satu Feature, atau satu Geometry
 * - reproyeksi ke WGS84 (EPSG:4326) bila perlu (mis. UTM EPSG:32748)
 * - buang nilai Z, bulatkan 6 desimal
 * - poligon: perbaiki self-intersection; garis: buang titik kembar berurutan
 * - atribut KEDALAMAN (jika ada) -> depth_min, depth_max, label, color, status
 * - setiap fitur diberi color, _kind, _name (bila ada), _length_m (garis)
 */
export function processGeoJSON(raw: any, opts: ProcessOptions = {}): ProcessResult {
  const fc = asCollection(raw);
  if (!fc) {
    throw new GeoJSONError(
      "File harus berupa GeoJSON (FeatureCollection, Feature, atau geometri Point/LineString/Polygon)."
    );
  }
  if (fc.features.length === 0) throw new GeoJSONError("File tidak berisi feature.");
  if (fc.features.length > MAX_FEATURES) {
    throw new GeoJSONError(`Jumlah feature melebihi batas ${MAX_FEATURES}.`);
  }

  const warnings: string[] = [];
  const userColor = normalizeColor(opts.color);

  // 1. Ambil semua geometri yang bisa dipakai
  const raws: { props: Record<string, any>; kind: GeomKind; coords: AnyCoords }[] = [];
  let skipped = 0;
  for (const f of fc.features) {
    const parts = extract(f?.geometry);
    if (!parts.length) {
      skipped++;
      continue;
    }
    const base = f?.properties && typeof f.properties === "object" ? f.properties : {};
    for (const part of parts) raws.push({ props: { ...base }, ...part });
  }
  if (!raws.length) {
    throw new GeoJSONError("Tidak ada geometri Point, LineString, atau Polygon yang valid di dalam file.");
  }
  if (skipped) {
    warnings.push(`${skipped} feature dilewati karena geometri kosong atau tidak didukung.`);
  }

  // 2. Tentukan CRS
  let allLonLat = true;
  for (const r of raws) {
    forEachPos(r.kind, r.coords, (p) => {
      if (Math.abs(p[0]) > 180 || Math.abs(p[1]) > 90) allLonLat = false;
    });
  }
  const declared = declaredEpsg(fc);
  let epsg = 4326;
  if (!allLonLat) {
    if (!declared || declared === 4326) {
      throw new GeoJSONError(
        "Koordinat bukan lon/lat dan CRS tidak terbaca. Ekspor ulang file ke EPSG:4326 (WGS84)."
      );
    }
    epsg = declared;
  }
  const conv = epsg === 4326 ? null : makeConverter(epsg);
  if (conv) warnings.push(`Koordinat direproyeksi dari EPSG:${epsg} ke WGS84.`);

  // 3. Reproyeksi + perbaikan geometri
  let failedFix = 0;
  let invalidAfterConv = 0;
  const items: Item[] = [];
  for (const r of raws) {
    let bad = false;
    let coords = mapPos(r.kind, r.coords, (p) => {
      const q = conv ? conv(p) : p;
      const x = round6(q[0]);
      const y = round6(q[1]);
      if (!Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) > 180 || Math.abs(y) > 90) bad = true;
      return [x, y];
    });
    if (bad) {
      invalidAfterConv++;
      continue;
    }

    if (r.kind === "line") {
      // buang titik kembar berurutan, lalu garis yang tersisa < 2 titik
      coords = (coords as Pos[][])
        .map((l) => l.filter((p, i) => i === 0 || p[0] !== l[i - 1][0] || p[1] !== l[i - 1][1]))
        .filter((l) => l.length >= 2);
      if (!coords.length) continue;
    } else if (r.kind === "polygon") {
      try {
        const fixed = polygonClipping.union(coords as any) as unknown as AnyCoords;
        if (fixed.length) coords = fixed;
        else continue; // luas nol, lewati
      } catch {
        failedFix++;
      }
    }
    items.push({ props: r.props, kind: r.kind, coords, depth: parseDepth(r.props) });
  }
  if (invalidAfterConv) {
    warnings.push(`${invalidAfterConv} geometri dilewati karena koordinat di luar jangkauan setelah reproyeksi.`);
  }
  if (failedFix) warnings.push(`${failedFix} poligon gagal diperbaiki otomatis dan disimpan apa adanya.`);
  if (!items.length) throw new GeoJSONError("Semua geometri kosong atau tidak valid.");

  // 4. Atribut kedalaman, warna, status
  const depthMaxes = [...new Set(items.filter((i) => i.depth).map((i) => i.depth![1]))].sort((a, b) => a - b);
  const n = depthMaxes.length;
  for (const it of items) {
    if (it.depth) {
      const [lo, hi] = it.depth;
      const rank = depthMaxes.indexOf(hi);
      const idx = n <= 1 ? 0 : Math.round((rank / (n - 1)) * (DEPTH_RAMP.length - 1));
      const rule = STATUS_RULES.find((r) => hi <= r.maxDepth) ?? STATUS_RULES[STATUS_RULES.length - 1];
      const sourceColor = featureColor(it.props);
      Object.assign(it.props, {
        depth_min: lo,
        depth_max: hi,
        label: `${fmt(lo)} - ${fmt(hi)} m`,
        // Pertahankan warna tematik dari file; gunakan ramp internal hanya jika file tidak memilikinya.
        color: sourceColor ?? normalizeColor(DEPTH_RAMP[idx]) ?? DEFAULT_COLOR,
        status: rule.status,
        status_color: normalizeColor(it.props.status_color) ?? normalizeColor(rule.color) ?? DEFAULT_COLOR,
      });
    } else if (it.kind === "polygon") {
      it.props.color = featureColor(it.props) ?? DEFAULT_COLOR;
    } else {
      const fallback = it.kind === "point" ? DEFAULT_POINT_COLOR : DEFAULT_LINE_COLOR;
      // warna pilihan admin > warna di atribut file > warna bawaan
      it.props.color = userColor ?? normalizeColor(it.props.color) ?? fallback;
    }
    it.props._kind = it.kind;
    const name = pickName(it.props);
    if (name) it.props._name = name;
    if (it.kind === "line") it.props._length_m = Math.round(lengthMeters(it.coords));
  }

  // 5. Legenda (kedalaman per jenis geometri + satu entri per jenis tanpa kedalaman)
  const depthLegend = new Map<string, LegendItem & { min: number }>();
  const kindLegend = new Map<GeomKind, LegendItem>();
  for (const it of items) {
    if (it.depth) {
      const label = it.props.label as string;
      const key = `${label}|${it.kind}`;
      if (!depthLegend.has(key)) {
        depthLegend.set(key, {
          label,
          color: it.props.color,
          status: it.props.status,
          kind: it.kind,
          min: it.depth[0],
        });
      }
    } else if (!kindLegend.has(it.kind)) {
      kindLegend.set(it.kind, { label: KIND_LEGEND_LABEL[it.kind], color: it.props.color, kind: it.kind });
    }
  }
  const legend: LegendItem[] = [
    ...[...depthLegend.values()].sort((a, b) => a.min - b.min).map(({ min: _m, ...rest }) => rest),
    ...KIND_ORDER.filter((k) => kindLegend.has(k)).map((k) => kindLegend.get(k)!),
  ];

  // 6. Bounding box + hitungan per jenis
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const typeCounts: Record<GeomKind, number> = { point: 0, line: 0, polygon: 0 };
  for (const it of items) {
    typeCounts[it.kind]++;
    forEachPos(it.kind, it.coords, (p) => {
      if (p[0] < minX) minX = p[0];
      if (p[0] > maxX) maxX = p[0];
      if (p[1] < minY) minY = p[1];
      if (p[1] > maxY) maxY = p[1];
    });
  }

  return {
    geojson: {
      type: "FeatureCollection",
      features: items.map((it) => ({
        type: "Feature" as const,
        properties: it.props,
        geometry: { type: MULTI_TYPE[it.kind], coordinates: it.coords },
      })),
    },
    featureCount: items.length,
    typeCounts,
    bbox: [minX, minY, maxX, maxY],
    legend,
    warnings,
    sourceCrs: `EPSG:${epsg}`,
  };
}
