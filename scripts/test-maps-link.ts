import { parseCoordinates, isShortMapsLink } from "../src/lib/maps-link";

let failed = 0;
function check(label: string, actual: unknown, expected: unknown) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"} ${label}${ok ? "" : ` -> ${JSON.stringify(actual)} (harap ${JSON.stringify(expected)})`}`);
}
const ll = (r: ReturnType<typeof parseCoordinates>) => r && [r.latitude, r.longitude, r.name ?? null];

check("koordinat polos", ll(parseCoordinates("-5.3496777, 105.3147189")), [-5.3496777, 105.3147189, null]);
check("koordinat tanpa koma", ll(parseCoordinates("-5.35 105.31")), [-5.35, 105.31, null]);
check("link search @", ll(parseCoordinates("https://www.google.com/maps/search/kost+perumahan+pemda+/@-5.3496777,105.3147189,17.4z/data=!3m1!4b1")), [-5.3496777, 105.3147189, null]);
check("link place pakai pin !3d!4d", ll(parseCoordinates("https://www.google.com/maps/place/Kost+Minang+Putri/@-5.3470000,105.3100000,17z/data=!3m1!4b1!4m6!3m5!1s0x0:0x1!8m2!3d-5.3465123!4d105.3121456!16s")), [-5.3465123, 105.3121456, "Kost Minang Putri"]);
check("link q=", ll(parseCoordinates("https://maps.google.com/?q=-5.351,105.316")), [-5.351, 105.316, null]);
check("link OSM", ll(parseCoordinates("https://www.openstreetmap.org/?mlat=-5.3501&mlon=105.3152#map=19/-5.3501/105.3152")), [-5.3501, 105.3152, null]);
check("nama ter-encode", parseCoordinates("https://www.google.com/maps/place/%22The+Cozzy+Kost%22+Exclusive+Itera/@-5.35,105.31,17z")?.name, '"The Cozzy Kost" Exclusive Itera');
check("teks biasa ditolak", parseCoordinates("Kost Bersaudara"), null);
check("di luar rentang ditolak", parseCoordinates("-95, 105"), null);
check("link pendek dikenali", isShortMapsLink("https://maps.app.goo.gl/AbCdEf123"), true);
check("domain lain bukan link pendek", isShortMapsLink("https://evil.example/maps"), false);

if (failed) { console.log(`${failed} gagal`); process.exit(1); }
console.log("Semua tes link Maps lulus");
