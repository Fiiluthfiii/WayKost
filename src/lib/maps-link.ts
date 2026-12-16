// Membaca titik koordinat dari teks yang ditempel operator:
// "lat, lng", atau link Google Maps / OpenStreetMap dalam berbagai bentuk.
// Tidak mengambil data apa pun dari Google; hanya membaca angka di dalam link.

export type LatLng = { latitude: number; longitude: number };
export type ParsedMapsLink = LatLng & { name?: string };

const NUM = "(-?\\d{1,3}(?:\\.\\d+)?)";

function valid(lat: number, lng: number): LatLng | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  if (lat === 0 && lng === 0) return null;
  return { latitude: Number(lat.toFixed(7)), longitude: Number(lng.toFixed(7)) };
}

function placeName(url: string) {
  const match = url.match(/\/maps\/place\/([^/@?]+)/);
  if (!match) return undefined;
  try {
    const name = decodeURIComponent(match[1].replace(/\+/g, " ")).trim();
    // Nama berupa koordinat ("-5.35,105.31") bukan nama tempat.
    return name && !/^-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?$/.test(name) ? name.slice(0, 120) : undefined;
  } catch {
    return undefined;
  }
}

export function parseCoordinates(input: string): ParsedMapsLink | null {
  const text = input.trim();
  if (!text) return null;

  let decoded = text;
  try { decoded = decodeURIComponent(text); } catch { /* biarkan apa adanya */ }

  // 1. Pin tempat Google Maps: ...!3d-5.35!4d105.31 (paling tepat, lebih tepat dari tengah layar).
  const pin = [...decoded.matchAll(new RegExp(`!3d${NUM}!4d${NUM}`, "g"))].pop();
  if (pin) {
    const point = valid(Number(pin[1]), Number(pin[2]));
    if (point) return { ...point, name: placeName(decoded) };
  }

  // 2. Parameter URL: q=, query=, ll=, destination=, center=, mlat/mlon (OSM).
  const param = decoded.match(new RegExp(`[?&](?:q|query|ll|sll|destination|daddr|center)=(?:loc:)?${NUM}\\s*,\\s*${NUM}`));
  if (param) {
    const point = valid(Number(param[1]), Number(param[2]));
    if (point) return { ...point, name: placeName(decoded) };
  }
  const osm = decoded.match(new RegExp(`mlat=${NUM}.*?mlon=${NUM}`)) ?? decoded.match(new RegExp(`#map=\\d+/${NUM}/${NUM}`));
  if (osm) {
    const point = valid(Number(osm[1]), Number(osm[2]));
    if (point) return point;
  }

  // 3. Tengah peta Google Maps: /@-5.35,105.31,17z
  const at = decoded.match(new RegExp(`@${NUM},${NUM}`));
  if (at) {
    const point = valid(Number(at[1]), Number(at[2]));
    if (point) return { ...point, name: placeName(decoded) };
  }

  // 4. /maps/place/-5.35,105.31 atau /maps/search/-5.35,+105.31
  const path = decoded.match(new RegExp(`/maps/(?:place|search|dir)/[^@]*?${NUM}\\s*,\\s*\\+?${NUM}`));
  if (path) {
    const point = valid(Number(path[1]), Number(path[2]));
    if (point) return point;
  }

  // 5. Koordinat polos: "-5.35, 105.31" atau "-5.35 105.31"
  const plain = text.match(new RegExp(`^${NUM}\\s*[,; ]\\s*${NUM}$`));
  if (plain) return valid(Number(plain[1]), Number(plain[2]));

  return null;
}

// Link pendek perlu dibuka dulu (redirect) untuk tahu koordinatnya.
const SHORT_HOSTS = new Set(["maps.app.goo.gl", "goo.gl", "g.co"]);
export function isShortMapsLink(input: string) {
  try {
    const url = new URL(input.trim());
    return url.protocol === "https:" && SHORT_HOSTS.has(url.hostname) && (url.hostname !== "goo.gl" || url.pathname.startsWith("/maps"));
  } catch {
    return false;
  }
}

function isGoogleHost(hostname: string) {
  return SHORT_HOSTS.has(hostname) || hostname === "google.com" || hostname.endsWith(".google.com") || /^(www\.)?google\.co(\.[a-z]{2})?$|^(www\.)?google\.[a-z]{2,3}$/.test(hostname);
}

// Server saja: ikuti redirect link pendek (hanya ke domain Google) tanpa membaca isi halaman.
export async function resolveShortMapsLink(input: string, maxHops = 5): Promise<string | null> {
  let current = input.trim();
  for (let hop = 0; hop < maxHops; hop += 1) {
    let url: URL;
    try { url = new URL(current); } catch { return null; }
    if (url.protocol !== "https:" || !isGoogleHost(url.hostname)) return null;
    if (parseCoordinates(current)) return current;
    const response = await fetch(url, { method: "GET", redirect: "manual", signal: AbortSignal.timeout(8000), headers: { "User-Agent": "Mozilla/5.0 WayKost-link-reader" } });
    const location = response.headers.get("location");
    await response.body?.cancel().catch(() => undefined);
    if (!location || response.status < 300 || response.status >= 400) return current;
    current = new URL(location, url).toString();
  }
  return current;
}

export async function coordinatesFromInput(input: string): Promise<ParsedMapsLink | null> {
  const direct = parseCoordinates(input);
  if (direct) return direct;
  if (!isShortMapsLink(input)) return null;
  const full = await resolveShortMapsLink(input).catch(() => null);
  return full ? parseCoordinates(full) : null;
}
