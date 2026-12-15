"use client";

import { useEffect, useRef } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

// Peta kecil satu titik, dipakai di halaman detail kost.
export default function PointMap({ latitude, longitude, color = "#1d4ed8", label }: { latitude: number; longitude: number; color?: string; label: string }) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!container.current) return;
    const map = new maplibregl.Map({
      container: container.current,
      center: [longitude, latitude],
      zoom: 16,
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
    const dot = document.createElement("span");
    dot.className = "s-dot s-dot-lg";
    dot.style.background = color;
    new maplibregl.Marker({ element: dot }).setLngLat([longitude, latitude]).addTo(map);
    return () => map.remove();
  }, [latitude, longitude, color]);

  return <div className="s-pointmap"><div ref={container} className="s-map-canvas" role="region" aria-label={label} /></div>;
}
