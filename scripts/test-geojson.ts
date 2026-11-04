import { readFileSync } from "node:fs";
import { processGeoJSON } from "../src/lib/geojson";

const file = process.argv[2] ?? "sample/BATIMETRI.geojson";
const r = processGeoJSON(JSON.parse(readFileSync(file, "utf8")));
console.log("CRS asal :", r.sourceCrs);
console.log("Feature  :", r.featureCount);
console.log("BBox     :", r.bbox);
console.log("Warnings :", r.warnings);
console.table(r.legend);
console.log("Contoh properti:", r.geojson.features[0].properties);
