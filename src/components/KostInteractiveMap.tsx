"use client";
import { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { PublicKost } from "@/components/KostCard";
import { demoKosts } from "@/components/KostCard";

const TYPES = ["SEMUA", "PUTRA", "PUTRI", "CAMPUR"] as const;
type MapType = (typeof TYPES)[number];
const typeLabel = (type: MapType) => (type === "SEMUA" ? "Semua" : type[0] + type.slice(1).toLowerCase());

export default function KostInteractiveMap({ compact = false }: { compact?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [activeType, setActiveType] = useState<MapType>("SEMUA");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState<PublicKost[]>(demoKosts());

  useEffect(() => {
    fetch("/api/kost", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : []))
      .then((data: PublicKost[]) => { if (data.length) setRows(data); })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!ref.current || mapRef.current) return;
    const map = new maplibregl.Map({
      container: ref.current,
      center: [105.314, -5.358],
      zoom: 13,
      style: {
        version: 8,
        sources: { osm: { type: "raster", tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"], tileSize: 256, attribution: "© OpenStreetMap" } },
        layers: [{ id: "osm", type: "raster", source: "osm" }],
      },
    });
    map.addControl(new maplibregl.NavigationControl(), "bottom-right");
    map.on("load", () => map.resize());
    const resize = () => map.resize();
    window.addEventListener("resize", resize);
    mapRef.current = map;
    return () => { window.removeEventListener("resize", resize); map.remove(); mapRef.current = null; };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const needle = query.trim().toLowerCase();
    const filtered = rows.filter((kost) =>
      (activeType === "SEMUA" || kost.tipe === activeType) &&
      (!onlyAvailable || (kost.kamarTersedia ?? 0) > 0) &&
      `${kost.nama} ${kost.alamat}`.toLowerCase().includes(needle));
    const holders = map as maplibregl.Map & { __wkMarkers?: maplibregl.Marker[] };
    (holders.__wkMarkers || []).forEach((marker) => marker.remove());
    holders.__wkMarkers = filtered.map((kost, index) => {
      const latitude = kost.latitude ?? -5.358 + ((index % 3) - 1) * 0.006;
      const longitude = kost.longitude ?? 105.314 + ((index % 4) - 1.5) * 0.006;
      const rooms = kost.kamarTersedia;
      const el = document.createElement("button");
      el.type = "button";
      el.className = `wk-map-marker ${kost.tipe.toLowerCase()}${rooms != null && rooms <= 0 ? " penuh" : ""}`;
      el.setAttribute("aria-label", `Lihat ${kost.nama}`);
      const state = rooms == null ? "" : rooms > 0 ? `<span class="wk-map-pop-state">Tersedia ${rooms} kamar</span>` : `<span class="wk-map-pop-state full">Penuh</span>`;
      const popup = new maplibregl.Popup({ offset: 18, closeButton: true, maxWidth: "300px" })
        .setHTML(`<div class="wk-map-pop"><strong>${kost.nama}</strong><p>${kost.alamat}</p><b>Rp ${kost.hargaMin.toLocaleString("id-ID")}<small>/bulan</small></b>${state}</div>`);
      return new maplibregl.Marker({ element: el }).setLngLat([longitude, latitude]).setPopup(popup).addTo(map);
    });
  }, [rows, activeType, onlyAvailable, query]);

  const countOf = (type: MapType) => (type === "SEMUA" ? rows.length : rows.filter((kost) => kost.tipe === type).length);

  return <div className={`wk-map-shell ${compact ? "compact" : ""}`}>
    <div ref={ref} className="wk-map-canvas" aria-label="Peta persebaran kost Dusun 7, Way Huwi" />
    <div className="wk-map-controls">
      <label className="wk-map-search">
        <span aria-hidden="true">⌕</span>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari nama kost, jalan, atau fasilitas..." aria-label="Cari kost" />
      </label>
      <div className="wk-map-pills">
        {TYPES.map((type) => <button type="button" key={type} className={activeType === type ? "active" : ""} aria-pressed={activeType === type} onClick={() => setActiveType(type)}>{typeLabel(type)} ({countOf(type)})</button>)}
        <button type="button" className={`wk-map-avail${onlyAvailable ? " active" : ""}`} aria-pressed={onlyAvailable} onClick={() => setOnlyAvailable((on) => !on)}>Ada Kamar Kosong</button>
      </div>
      <div className="wk-map-layers">
        <b>LAPISAN GEOSPASIAL</b><span>4 Layer Aktif</span>
        <label><input type="checkbox" defaultChecked /> Titik Hunian Kost</label>
        <label><input type="checkbox" defaultChecked /> Kampus ITERA</label>
        <label><input type="checkbox" defaultChecked /> Fasilitas / Toko</label>
        <label><input type="checkbox" defaultChecked /> Batas Dusun 7</label>
      </div>
    </div>
    <div className="wk-map-legend">
      <span><i className="putra" /> Kost Putra</span>
      <span><i className="putri" /> Kost Putri</span>
      <span><i className="campur" /> Kost Campur</span>
    </div>
  </div>;
}
