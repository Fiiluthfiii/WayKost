"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { categoryIconKey } from "@/lib/category";
import { kindsOf, type DatasetMeta, type GeomKind } from "@/lib/types";
import type { FocusRequest } from "./MapView";

const MapView = dynamic(() => import("./MapView"), { ssr: false, loading: () => <div className="map-loading">Memuat peta...</div> });
function Swatch({ kind, color }: { kind: GeomKind; color: string }) { if (kind === "point") return <svg className="sw" viewBox="0 0 24 32" width="14" height="19"><path d="M12 31C12 31 2 19 2 12a10 10 0 0 1 20 0c0 7-10 19-10 19z" fill={color} stroke="#fff" strokeWidth="2"/><circle cx="12" cy="12" r="4" fill="#fff"/></svg>; if (kind === "line") return <svg className="sw" viewBox="0 0 24 20" width="20" height="18"><circle cx="5" cy="16" r="2.5" fill={color}/><circle cx="19" cy="4" r="2.5" fill={color}/><path d="m7 14 10-8" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round"/></svg>; return <svg className="sw" viewBox="0 0 24 24" width="19" height="19"><path d="m5 5 12-1 3 8-7 8-9-4Z" fill={`${color}33`} stroke={color} strokeWidth="2" strokeLinejoin="round"/><path d="m5 5 8 5 7 2M13 10l-1 10" fill="none" stroke={color} strokeWidth="1.5"/></svg>; }
function SidebarSwatch({ category, kind, color }: { category: string; kind: GeomKind; color: string }) { const icon = categoryIconKey(category); if (kind !== "point" || !icon) return <Swatch kind={kind} color={color}/>; const shape = icon === "beach" ? <><path d="M9 18h18M10 18c3-4 5-7 8-7s5 3 8 7M18 11v13M18 24c0 2 2 3 4 2"/><path d="M11 17c2 2 4 2 7 0s5 2 8 0"/></> : icon === "pier" ? <><circle cx="18" cy="10" r="3"/><path d="M18 13v13M8 22c1 6 5 8 10 8s9-2 10-8M8 22h6M28 22h-6"/></> : icon === "island" ? <><path d="M7 25c4-7 7-8 10-3 3-6 7-5 12 3-6 2-15 2-22 0Z"/><path d="M17 22l2-8 3 8"/></> : icon === "waterfall" ? <><path d="M12 9v7c0 4 3 4 3 8M19 9v5c0 4 3 4 3 8"/><path d="M8 27c6-3 14-3 20 0"/></> : <><path d="m8 16 10-8 10 8M11 15v11h14V15M17 26v-6h3v6"/></>; return <svg className="sw category-swatch" viewBox="0 0 36 44" width="18" height="22"><path d="M18 42S4 27 4 16a14 14 0 1 1 28 0c0 11-14 26-14 26Z" fill={color} stroke="#fff" strokeWidth="2"/><g fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{shape}</g></svg>; }
function ZoomIcon() { return <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>; }
function DepthProfile({ stats }: { stats: NonNullable<DatasetMeta["depthStats"]> }) { const values = stats.values.length > 1 ? stats.values : [stats.min, stats.max]; const path = values.map((value, index) => { const x = 8 + (index / Math.max(values.length - 1, 1)) * 262; const y = 8 + ((value - stats.min) / Math.max(stats.max - stats.min, 1)) * 30; return `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`; }).join(" "); return <div className="dataset-depth-card"><div className="depth-meta"><span>Data kedalaman</span><span>{stats.contours} Kontur</span><b>Profil GeoJSON</b></div><div className="depth-labels"><span>{stats.min.toFixed(1)}m</span><span>{((stats.min + stats.max) / 2).toFixed(1)}m</span><span>{stats.max.toFixed(1)}m</span></div><div className="depth-gradient"/><div className="depth-caption"><span>Penampang Melintang</span><b>Maks: {stats.max.toFixed(1)}m</b></div><svg className="depth-chart" viewBox="0 0 280 48" preserveAspectRatio="none"><path d={`${path} L270 46 L8 46 Z`} fill="#d8efff"/><path d={path} fill="none" stroke="#0089d0" strokeWidth="2"/></svg></div>; }
export default function DashboardClient({ datasets }: { datasets: DatasetMeta[] }) { const [visible, setVisible] = useState<Record<string, boolean>>(() => Object.fromEntries(datasets.map((d) => [d.id, true]))); const [focus, setFocus] = useState<FocusRequest>(null); const [basemap, setBasemap] = useState<"street" | "satellite">("satellite"); const activeCount = datasets.filter((d) => visible[d.id]).length; const featureCount = datasets.reduce((sum, d) => sum + d.featureCount, 0); const focusLayer = (d: DatasetMeta) => { if (d.bbox) { setVisible((v) => ({ ...v, [d.id]: true })); setFocus({ id: d.id, n: Date.now() }); } }; return <div className="dash"><aside className="sidebar map-management-panel"><div className="map-panel-head"><div className="map-brand-icon">◎</div><div><h2>Manajemen Spasial</h2><span>{activeCount} Layer Aktif</span></div></div>{datasets.length === 0 && <p className="muted">Belum ada data yang dipublikasikan.</p>}<ul className="layers">{datasets.map((d) => { const kinds = kindsOf(d.legend); const firstColor = d.legend[0]?.color ?? "#3b82f6"; const isBathymetry = !!d.depthStats; const showLegend = !isBathymetry && visible[d.id] && d.legend.length > 0 && (d.legend.length > 1 || !!d.legend[0].status); return <li className={`dataset-layer ${isBathymetry ? "is-bathymetry" : ""}`} key={d.id}><div className="layer-row"><label className="layer"><span className="layer-icon"><SidebarSwatch category={d.category} kind={kinds[0]} color={firstColor}/></span><span className="layer-text"><span>{d.name}</span><small>{d.category}</small></span><input type="checkbox" checked={!!visible[d.id]} onChange={(e) => setVisible((v) => ({ ...v, [d.id]: e.target.checked }))}/></label>{d.bbox && <button type="button" className="icon-btn" title="Zoom ke layer ini" onClick={() => focusLayer(d)}><ZoomIcon/></button>}</div>{isBathymetry && visible[d.id] && d.depthStats && <DepthProfile stats={d.depthStats}/>} {showLegend && <div className="legend">{d.legend.map((l) => <div className="legend-row" key={`${l.label}-${l.kind ?? "polygon"}`}><Swatch kind={l.kind ?? "polygon"} color={l.color}/><span>{l.label}</span>{l.status && <small>{l.status}</small>}</div>)}</div>}</li>; })}</ul><div className="stats"><h3>Statistik</h3><div className="stat"><span>Total Dataset:</span><b>{datasets.length}</b></div><div className="stat"><span>Aktif:</span><b className="green">{activeCount}</b></div></div></aside><aside className="location-panel"><div className="location-head"><strong>📍 &nbsp; Daftar Lokasi</strong><span>{featureCount} Fitur Terverifikasi</span></div><label className="location-search">⌕ <input placeholder="Cari titik lokasi..." /></label><div className="location-filters"><button type="button" className="active">Semua</button><button type="button">Wisata</button><button type="button">Dermaga</button></div>{datasets.map((d) => <button type="button" className="location-item" key={d.id} onClick={() => focusLayer(d)} disabled={!d.bbox}><span className="location-item-icon"><SidebarSwatch category={d.category} kind={kindsOf(d.legend)[0]} color={d.legend[0]?.color ?? "#08a98d"}/></span><span><b>{d.name}</b><small>{d.category}</small></span><em>Lihat di Peta</em></button>)}</aside><aside className="basemap-card"><span>🗺️ BASEMAP</span><button type="button" className={basemap === "street" ? "selected" : ""} onClick={() => setBasemap("street")}>● &nbsp; Street</button><button type="button" className={basemap === "satellite" ? "selected" : ""} onClick={() => setBasemap("satellite")}>♧ &nbsp; Satellite</button></aside><MapView datasets={datasets} visible={visible} focus={focus} basemap={basemap}/></div>; }
if (typeof window !== "undefined") {
  const installMobileMapTools = () => {
    const dashboard = document.querySelector<HTMLElement>(".dash");
    if (!dashboard || dashboard.querySelector(".mobile-map-tools")) return;
    const tools = document.createElement("div");
    tools.className = "mobile-map-tools";
    tools.setAttribute("aria-label", "Kontrol dashboard peta");
    const options = [
      ["layers", "≋", "Manajemen layer"],
      ["locations", "⌖", "Daftar lokasi"],
      ["basemap", "▧", "Basemap"],
    ];
    options.forEach(([panel, icon, label]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "mobile-map-tool";
      button.title = label;
      button.setAttribute("aria-label", label);
      button.textContent = icon;
      button.addEventListener("click", () => {
        const target = dashboard.querySelector<HTMLElement>(panel === "layers" ? ".sidebar" : `.${panel === "locations" ? "location-panel" : "basemap-card"}`);
        const wasOpen = target?.classList.contains("mobile-panel-open");
        dashboard.querySelectorAll<HTMLElement>(".sidebar, .location-panel, .basemap-card").forEach((item) => item.classList.remove("mobile-panel-open"));
        tools.querySelectorAll("button").forEach((item) => item.classList.remove("selected"));
        if (target && !wasOpen) { target.classList.add("mobile-panel-open"); button.classList.add("selected"); }
      });
      tools.appendChild(button);
    });
    dashboard.appendChild(tools);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", installMobileMapTools);
  else installMobileMapTools();
  new MutationObserver(installMobileMapTools).observe(document.documentElement, { childList: true, subtree: true });
}
