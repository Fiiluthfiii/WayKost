// Uji otomatis pemrosesan GeoJSON: npm run test:all
import { existsSync, readFileSync } from "node:fs";
import proj4 from "proj4";
import { GeoJSONError, processGeoJSON } from "../src/lib/geojson";

let pass = 0, fail = 0;
function check(name: string, cond: boolean, extra?: unknown) {
  if (cond) { pass++; console.log(`  ok   ${name}`); }
  else { fail++; console.log(`  GAGAL ${name}`, extra ?? ""); }
}
function throws(name: string, fn: () => unknown) {
  try { fn(); fail++; console.log(`  GAGAL ${name} (tidak melempar error)`); }
  catch (e) { check(name, e instanceof GeoJSONError, e); }
}
const fc = (...features: any[]) => ({ type: "FeatureCollection", features });
const feat = (geometry: any, properties: any = {}) => ({ type: "Feature", properties, geometry });

console.log("Titik");
{
  const r = processGeoJSON(fc(
    feat({ type: "Point", coordinates: [105.2, -5.6, 12] }, { Nama: "Balai Desa" }),
    feat({ type: "MultiPoint", coordinates: [[105.21, -5.61], [105.22, -5.62]] }),
  ), { color: "#1e88e5" });
  check("2 fitur titik", r.featureCount === 2 && r.typeCounts.point === 2);
  check("jadi MultiPoint", r.geojson.features.every((f) => f.geometry.type === "MultiPoint"));
  check("Z dibuang", r.geojson.features[0].geometry.coordinates[0].length === 2);
  check("warna admin dipakai", r.geojson.features[0].properties.color === "#1e88e5");
  check("nama terbaca", r.geojson.features[0].properties._name === "Balai Desa");
  check("legenda berjenis point", r.legend.length === 1 && r.legend[0].kind === "point");
  check("bbox benar", r.bbox[0] === 105.2 && r.bbox[3] === -5.6, r.bbox);
}

console.log("Garis");
{
  const r = processGeoJSON(fc(
    feat({ type: "LineString", coordinates: [[105.2, -5.6], [105.2, -5.6], [105.21, -5.6], [105.21, -5.61]] }),
    feat({ type: "LineString", coordinates: [[105.2, -5.6]] }), // 1 titik -> dilewati
  ));
  check("garis 1 titik dilewati", r.featureCount === 1 && r.warnings.some((w) => w.includes("dilewati")), r.warnings);
  const f = r.geojson.features[0];
  check("titik kembar dibuang", f.geometry.coordinates[0].length === 3, f.geometry.coordinates);
  check("panjang terhitung", f.properties._length_m > 1000 && f.properties._length_m < 3000, f.properties._length_m);
  check("warna garis bawaan", f.properties.color === "#f57c00");
}

console.log("Poligon + campuran + GeometryCollection");
{
  const bow = [[[105.2, -5.6], [105.21, -5.61], [105.21, -5.6], [105.2, -5.61], [105.2, -5.6]]]; // dasi (self-intersect)
  const r = processGeoJSON(fc(
    feat({ type: "Polygon", coordinates: bow }, { color: "#00ff00" }),
    feat({ type: "Point", coordinates: [105.2, -5.6] }),
    feat({ type: "GeometryCollection", geometries: [
      { type: "Point", coordinates: [105.3, -5.7] },
      { type: "LineString", coordinates: [[105.3, -5.7], [105.31, -5.71]] },
    ] }),
    feat(null),
  ));
  check("campuran terbaca", r.typeCounts.polygon === 1 && r.typeCounts.point === 2 && r.typeCounts.line === 1, r.typeCounts);
  check("poligon dasi diperbaiki", r.geojson.features[0].geometry.type === "MultiPolygon" && r.geojson.features[0].geometry.coordinates.length >= 1);
  check("warna poligon dari atribut", r.geojson.features[0].properties.color === "#00ff00");
  check("feature null dilewati", r.warnings.some((w) => w.includes("1 feature dilewati")), r.warnings);
}

console.log("Reproyeksi UTM");
{
  const t = proj4("EPSG:4326", "+proj=utm +zone=48 +south +datum=WGS84 +units=m +no_defs");
  const [x, y] = t.forward([105.22, -5.62]);
  const r = processGeoJSON({
    type: "FeatureCollection",
    crs: { type: "name", properties: { name: "urn:ogc:def:crs:EPSG::32748" } },
    features: [feat({ type: "Point", coordinates: [x, y] }), feat({ type: "LineString", coordinates: [[x, y], [x + 500, y + 500]] })],
  });
  const p = r.geojson.features[0].geometry.coordinates[0];
  check("titik UTM kembali ke lon/lat", Math.abs(p[0] - 105.22) < 1e-4 && Math.abs(p[1] + 5.62) < 1e-4, p);
  check("sourceCrs", r.sourceCrs === "EPSG:32748");
}

console.log("Kedalaman pada titik/garis");
{
  const r = processGeoJSON(fc(
    feat({ type: "Point", coordinates: [105.2, -5.6] }, { KEDALAMAN: "0,3-3,4" }),
    feat({ type: "LineString", coordinates: [[105.2, -5.6], [105.21, -5.6]] }, { KEDALAMAN: "12,8-16" }),
  ));
  check("status dari kedalaman", r.geojson.features[0].properties.status === "Dangkal" && r.geojson.features[1].properties.status === "Dalam", r.geojson.features.map((f) => f.properties.status));
}

console.log("Bentuk input lain");
{
  check("satu Feature", processGeoJSON(feat({ type: "Point", coordinates: [105, -5] })).featureCount === 1);
  check("satu Geometry", processGeoJSON({ type: "LineString", coordinates: [[105, -5], [105.1, -5.1]] }).featureCount === 1);
  check("warna #rgb", processGeoJSON(fc(feat({ type: "Point", coordinates: [105, -5] })), { color: "#f00" }).geojson.features[0].properties.color === "#ff0000");
  check("warna ngawur -> bawaan", processGeoJSON(fc(feat({ type: "Point", coordinates: [105, -5] })), { color: "merah" }).geojson.features[0].properties.color === "#e53935");
}

console.log("Input salah harus ditolak rapi");
throws("bukan GeoJSON", () => processGeoJSON({ foo: 1 }));
throws("null", () => processGeoJSON(null));
throws("kosong", () => processGeoJSON(fc()));
throws("tanpa geometri valid", () => processGeoJSON(fc(feat(null), feat({ type: "Point", coordinates: [] }))));
throws("koordinat besar tanpa CRS", () => processGeoJSON(fc(feat({ type: "Point", coordinates: [524893, 9378921] }))));
throws("CRS tak didukung", () => processGeoJSON({ type: "FeatureCollection", crs: { properties: { name: "EPSG:23830" } }, features: [feat({ type: "Point", coordinates: [524893, 9378921] })] }));

console.log("File contoh");
for (const file of ["BATIMETRI.geojson", "FASILITAS_titik.geojson", "JALUR_garis.geojson", "CAMPURAN.geojson"]) {
  if (!existsSync(`sample/${file}`)) { console.log(`  lewati ${file} (file contoh tidak tersedia)`); continue; }
  try {
    const r = processGeoJSON(JSON.parse(readFileSync(`sample/${file}`, "utf8")));
    check(`${file}: ${r.featureCount} fitur ${JSON.stringify(r.typeCounts)}`, r.featureCount > 0);
  } catch (e) { check(file, false, e); }
}

console.log(`\n${pass} lulus, ${fail} gagal`);
process.exit(fail ? 1 : 0);
