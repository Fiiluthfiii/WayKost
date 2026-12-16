"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import maplibregl, { type StyleSpecification } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

type Tipe = "PUTRA" | "PUTRI" | "CAMPUR";
type MapKost = {
  id: string; slug: string; nama: string; alamat: string; tipe: Tipe; hargaMin: number; periodeSewa?: "BULANAN" | "TAHUNAN";
  kamarTersedia: number | null; latitude: number; longitude: number; foto?: { url: string | null }[];
};

const CENTER: [number, number] = [105.314, -5.358];
const COLORS: Record<Tipe, string> = { PUTRI: "#c2410c", PUTRA: "#1d4ed8", CAMPUR: "#0f766e" };
const LABELS: Record<Tipe, string> = { PUTRI: "Putri", PUTRA: "Putra", CAMPUR: "Campur" };
const STYLES: Record<"peta" | "satelit", StyleSpecification> = {
  peta: { version: 8, sources: { base: { type: "raster", tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"], tileSize: 256, attribution: "© OpenStreetMap" } }, layers: [{ id: "base", type: "raster", source: "base" }] },
  satelit: { version: 8, sources: { base: { type: "raster", tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"], tileSize: 256, attribution: "© Esri" } }, layers: [{ id: "base", type: "raster", source: "base" }] },
};

const priceText = (value: number, periode?: string) => (value > 0 ? `Rp ${value.toLocaleString("id-ID")}/${periode === "TAHUNAN" ? "tahun" : "bulan"}` : "Harga belum didata");
const roomsLabel = (rooms: number | null) => (rooms == null ? "Kamar belum dicatat" : rooms > 0 ? `${rooms} kamar kosong` : "Kamar penuh");

export default function PetaKost() {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markers = useRef(new Map<string, { marker: maplibregl.Marker; el: HTMLButtonElement }>());
  const [rows, setRows] = useState<MapKost[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [query, setQuery] = useState("");
  const [tipe, setTipe] = useState<Tipe | "">("");
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [basemap, setBasemap] = useState<"peta" | "satelit">("peta");

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows.filter((kost) => (!tipe || kost.tipe === tipe) && (!onlyOpen || (kost.kamarTersedia ?? 0) > 0) && (!needle || `${kost.nama} ${kost.alamat}`.toLowerCase().includes(needle)));
  }, [rows, query, tipe, onlyOpen]);
  const selected = filtered.find((kost) => kost.id === selectedId) ?? null;

  // Buat peta sekali.
  useEffect(() => {
    if (!container.current) return;
    const map = new maplibregl.Map({
      container: container.current, center: CENTER, zoom: 14, style: STYLES.peta, attributionControl: { compact: true },
      locale: { "NavigationControl.ZoomIn": "Perbesar", "NavigationControl.ZoomOut": "Perkecil", "GeolocateControl.FindMyLocation": "Lokasi saya" },
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    map.addControl(new maplibregl.GeolocateControl({ positionOptions: { enableHighAccuracy: true } }), "top-right");
    mapRef.current = map;
    const store = markers.current;
    return () => { store.forEach(({ marker }) => marker.remove()); store.clear(); map.remove(); mapRef.current = null; };
  }, []);

  // Ambil data kost.
  useEffect(() => {
    fetch("/api/kost")
      .then((response) => { if (!response.ok) throw new Error(); return response.json() as Promise<MapKost[]>; })
      .then((data) => { setRows(data.filter((kost) => Number.isFinite(kost.latitude) && Number.isFinite(kost.longitude))); setStatus("ready"); })
      .catch(() => setStatus("error"));
  }, []);

  // Buat penanda untuk setiap kost, lalu muat peta ke semua titik.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !rows.length) return;
    const bounds = new maplibregl.LngLatBounds();
    for (const kost of rows) {
      // Selalu masukkan ke area peta, juga untuk penanda yang sudah ada,
      // supaya fitBounds tidak menerima area kosong (penyebab crash).
      bounds.extend([kost.longitude, kost.latitude]);
      if (markers.current.has(kost.id)) continue;
      const el = document.createElement("button");
      el.type = "button";
      el.className = "s-dot";
      el.style.background = COLORS[kost.tipe];
      el.setAttribute("aria-label", `${kost.nama}, ${priceText(kost.hargaMin, kost.periodeSewa)}`);
      el.addEventListener("click", (event) => { event.stopPropagation(); setSelectedId(kost.id); });
      markers.current.set(kost.id, { el, marker: new maplibregl.Marker({ element: el }).setLngLat([kost.longitude, kost.latitude]).addTo(map) });
    }
    if (rows.length > 1) map.fitBounds(bounds, { padding: 70, maxZoom: 16, duration: 0 });
    else map.jumpTo({ center: [rows[0].longitude, rows[0].latitude], zoom: 15.5 });
  }, [rows]);

  // Sembunyikan penanda yang tidak lolos filter, tandai yang dipilih.
  useEffect(() => {
    const visible = new Set(filtered.map((kost) => kost.id));
    markers.current.forEach(({ el }, id) => {
      el.style.display = visible.has(id) ? "" : "none";
      el.classList.toggle("is-selected", id === selectedId);
    });
  }, [filtered, selectedId]);

  function choose(kost: MapKost) {
    setSelectedId(kost.id);
    mapRef.current?.flyTo({ center: [kost.longitude, kost.latitude], zoom: Math.max(mapRef.current.getZoom(), 16), duration: 700 });
    container.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function switchBasemap(next: "peta" | "satelit") {
    setBasemap(next);
    mapRef.current?.setStyle(STYLES[next]);
  }

  const count = (value: Tipe | "") => (value ? rows.filter((kost) => kost.tipe === value).length : rows.length);
  const photo = selected?.foto?.find((item) => item.url)?.url;

  return (
    <div className="s-peta">
      <aside className="s-peta-side">
        <div className="s-peta-head">
          <h1>Peta Kost Dusun 7</h1>
          <p>Ketuk titik di peta atau pilih dari daftar.</p>
        </div>
        <label className="s-input-label">
          <span className="s-sr">Cari kost</span>
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari nama kost atau jalan" />
        </label>
        <div className="s-peta-filter" role="group" aria-label="Tipe kost">
          {(["", "PUTRI", "PUTRA", "CAMPUR"] as const).map((value) => (
            <button key={value || "semua"} type="button" aria-pressed={tipe === value} onClick={() => setTipe(value)}>
              {value && <i style={{ background: COLORS[value] }} />}{value ? LABELS[value] : "Semua"} <small>{count(value)}</small>
            </button>
          ))}
        </div>
        <label className="s-check"><input type="checkbox" checked={onlyOpen} onChange={(event) => setOnlyOpen(event.target.checked)} /> Hanya yang masih ada kamar kosong</label>

        <p className="s-peta-count" aria-live="polite">
          {status === "loading" ? "Memuat data kost…" : status === "error" ? "Data kost belum bisa dimuat. Coba muat ulang halaman." : `${filtered.length} kost ditemukan`}
        </p>
        <ul className="s-peta-list">
          {filtered.map((kost) => (
            <li key={kost.id}>
              <button type="button" onClick={() => choose(kost)} aria-current={kost.id === selectedId ? "true" : undefined}>
                <i style={{ background: COLORS[kost.tipe] }} aria-hidden="true" />
                <span>
                  <b>{kost.nama}</b>
                  <small>{priceText(kost.hargaMin, kost.periodeSewa)} · <em className={(kost.kamarTersedia ?? 0) > 0 ? "s-green" : ""}>{roomsLabel(kost.kamarTersedia)}</em></small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <div className="s-peta-map">
        <div ref={container} className="s-map-canvas" role="region" aria-label="Peta persebaran kost" />
        <div className="s-basemap" role="group" aria-label="Jenis peta">
          <button type="button" aria-pressed={basemap === "peta"} onClick={() => switchBasemap("peta")}>Peta</button>
          <button type="button" aria-pressed={basemap === "satelit"} onClick={() => switchBasemap("satelit")}>Satelit</button>
        </div>
        {selected && (
          <div className="s-peta-card">
            <button type="button" className="s-peta-close" onClick={() => setSelectedId(null)} aria-label="Tutup">×</button>
            <div className="s-peta-card-photo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {photo ? <img src={photo} alt="" /> : <span aria-hidden="true">{selected.nama.slice(0, 1)}</span>}
            </div>
            <div className="s-peta-card-body">
              <span className={`s-tag-inline t-${selected.tipe.toLowerCase()}`}>Kost {LABELS[selected.tipe].toLowerCase()}</span>
              <h2>{selected.nama}</h2>
              <p className="s-muted">{selected.alamat}</p>
              <p><b>{priceText(selected.hargaMin, selected.periodeSewa)}</b> · <span className={(selected.kamarTersedia ?? 0) > 0 ? "s-green" : "s-red"}>{roomsLabel(selected.kamarTersedia)}</span></p>
              <div className="s-peta-card-actions">
                <Link href={`/kost/${selected.slug}`} className="s-btn s-btn-blue">Lihat detail</Link>
                <a href={`https://www.google.com/maps/dir/?api=1&destination=${selected.latitude},${selected.longitude}`} target="_blank" rel="noreferrer" className="s-link">Petunjuk arah ↗</a>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
