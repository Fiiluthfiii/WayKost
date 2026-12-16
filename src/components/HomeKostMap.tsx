"use client";

import { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

type MapKost = { id: string; slug: string; nama: string; tipe: "PUTRA" | "PUTRI" | "CAMPUR"; hargaMin: number; periodeSewa?: "BULANAN" | "TAHUNAN"; latitude: number; longitude: number };

const CENTER: [number, number] = [105.314, -5.358];
const COLORS: Record<MapKost["tipe"], string> = { PUTRI: "#c2410c", PUTRA: "#1d4ed8", CAMPUR: "#0f766e" };

// Peta ringkas untuk beranda: hanya titik kost + popup sederhana.
export default function HomeKostMap() {
  const container = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    if (!container.current) return;
    const map = new maplibregl.Map({
      container: container.current,
      center: CENTER,
      zoom: 14,
      cooperativeGestures: true,
      locale: {
        "CooperativeGesturesHandler.WindowsHelpText": "Tekan Ctrl sambil scroll untuk memperbesar peta",
        "CooperativeGesturesHandler.MacHelpText": "Tekan ⌘ sambil scroll untuk memperbesar peta",
        "CooperativeGesturesHandler.MobileHelpText": "Gunakan dua jari untuk menggeser peta",
        "NavigationControl.ZoomIn": "Perbesar",
        "NavigationControl.ZoomOut": "Perkecil",
      },
      attributionControl: { compact: true },
      style: {
        version: 8,
        sources: { osm: { type: "raster", tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"], tileSize: 256, attribution: "© OpenStreetMap" } },
        layers: [{ id: "osm", type: "raster", source: "osm" }],
      },
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

    const markers: maplibregl.Marker[] = [];
    let cancelled = false;

    fetch("/api/kost")
      .then((response) => { if (!response.ok) throw new Error(); return response.json() as Promise<MapKost[]>; })
      .then((rows) => {
        if (cancelled) return;
        const points = rows.filter((row) => Number.isFinite(row.latitude) && Number.isFinite(row.longitude));
        const bounds = new maplibregl.LngLatBounds();
        for (const kost of points) {
          const dot = document.createElement("span");
          dot.className = "s-dot";
          dot.style.background = COLORS[kost.tipe] ?? "#1d4ed8";

          // Isi popup dibuat dengan textContent agar nama kost tidak dieksekusi sebagai HTML.
          const box = document.createElement("div");
          box.className = "s-pop";
          const title = document.createElement("b");
          title.textContent = kost.nama;
          const price = document.createElement("span");
          price.textContent = kost.hargaMin > 0 ? `Rp ${kost.hargaMin.toLocaleString("id-ID")} / ${kost.periodeSewa === "TAHUNAN" ? "tahun" : "bulan"}` : "Harga belum didata";
          const link = document.createElement("a");
          link.href = `/kost/${kost.slug}`;
          link.textContent = "Lihat detail →";
          box.append(title, price, link);

          markers.push(new maplibregl.Marker({ element: dot }).setLngLat([kost.longitude, kost.latitude]).setPopup(new maplibregl.Popup({ offset: 14, closeButton: false }).setDOMContent(box)).addTo(map));
          bounds.extend([kost.longitude, kost.latitude]);
        }
        if (points.length > 1) map.fitBounds(bounds, { padding: 60, maxZoom: 16, duration: 0 });
        else if (points.length === 1) map.jumpTo({ center: [points[0].longitude, points[0].latitude], zoom: 15 });
        setStatus("ready");
      })
      .catch(() => { if (!cancelled) setStatus("error"); });

    return () => { cancelled = true; markers.forEach((marker) => marker.remove()); map.remove(); };
  }, []);

  return (
    <div className="s-map">
      <div ref={container} className="s-map-canvas" role="region" aria-label="Peta lokasi kost di Dusun 7" />
      {status === "error" && <p className="s-map-msg">Titik kost belum dapat dimuat. Coba muat ulang halaman.</p>}
    </div>
  );
}
