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
      ["wind", "wind", "Data angin"],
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
      button.innerHTML = panel === "wind"
        ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h11c2.2 0 2.2-3 0-3-1 0-1.7.5-2.2 1.2M3 12h16c2.2 0 2.2-3 0-3-.9 0-1.6.4-2.1 1M3 16h11c2.2 0 2.2 3 0 3-1 0-1.7-.5-2.2-1.2"/></svg>`
        : panel === "layers"
          ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/></svg>`
          : panel === "locations"
            ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>`
            : `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 8 4.5-8 4.5-8-4.5L12 3Z"/><path d="m4 12 8 4.5 8-4.5M4 16.5l8 4.5 8-4.5"/></svg>`;
      button.addEventListener("click", () => {
        const target = dashboard.querySelector<HTMLElement>(panel === "layers" ? ".sidebar" : panel === "wind" ? ".wind-panel" : `.${panel === "locations" ? "location-panel" : "basemap-card"}`);
        const wasOpen = target?.classList.contains("mobile-panel-open");
        dashboard.querySelectorAll<HTMLElement>(".sidebar, .location-panel, .basemap-card, .wind-panel").forEach((item) => item.classList.remove("mobile-panel-open"));
        tools.querySelectorAll("button").forEach((item) => item.classList.remove("selected"));
        if (target && !wasOpen) { target.classList.add("mobile-panel-open"); button.classList.add("selected"); }
      });
      tools.appendChild(button);
    });
    dashboard.appendChild(tools);
  };
  const installWindPanel = () => {
    const dashboard = document.querySelector<HTMLElement>(".dash");
    if (!dashboard) return;
    const existingPanel = dashboard.querySelector<HTMLElement>(".wind-panel");
    if (existingPanel) return;
    const panel = document.createElement("aside");
    panel.className = "wind-panel";
    panel.setAttribute("aria-label", "Data angin dan arah evakuasi");
      panel.innerHTML = `<div class="wind-panel-head"><div class="wind-panel-title"><span class="wind-panel-icon">≋</span><div><h2>Data Angin &amp; Arah Evakuasi</h2><b>DATA ANGIN PER BULAN</b></div></div><span class="wind-active-month">Bulan Aktif: Januari</span></div><div class="wind-months">${["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"].map((month, index) => `<button type="button" class="wind-month${index === 0 ? " active" : ""}" data-month="${month}">${month}</button>`).join("")}</div><section class="wind-card"><div class="wind-card-head"><h3>WINDROSE – JANUARI</h3><span>BMKG<br/><small>Stamar</small></span></div><div class="windrose"><svg viewBox="0 0 260 260" role="img" aria-label="Windrose Januari"><g class="wind-grid"><circle cx="130" cy="130" r="22"/><circle cx="130" cy="130" r="44"/><circle cx="130" cy="130" r="66"/><circle cx="130" cy="130" r="88"/><circle cx="130" cy="130" r="110"/><path d="M130 20v220M20 130h220M52 52l156 156M208 52 52 208"/></g><g class="wind-sectors"><path class="wind-sector wind-sector-mint" d="M130 130 96 64 A76 76 0 0 1 114 57 Z"/><path class="wind-sector wind-sector-yellow" d="M96 64 A76 76 0 0 1 114 57 L112 72 A60 60 0 0 0 99 77 Z"/><path class="wind-sector wind-sector-red" d="M96 64 A76 76 0 0 1 114 57 L113 61 A72 72 0 0 0 98 67 Z"/><path class="wind-sector wind-sector-mint" d="M130 130 174 36 A104 104 0 0 1 203 61 Z"/><path class="wind-sector wind-sector-yellow" d="M174 36 A104 104 0 0 1 203 61 L161 91 A52 52 0 0 0 152 83 Z"/><path class="wind-sector wind-sector-red" d="M174 36 A104 104 0 0 1 203 61 L198 64 A98 98 0 0 0 176 42 Z"/><path class="wind-sector wind-sector-mint" d="M32 91 A104 104 0 0 0 32 169 L130 130 Z"/><path class="wind-sector wind-sector-yellow" d="M32 91 A104 104 0 0 0 32 169 L70 155 A65 65 0 0 1 70 105 Z"/><path class="wind-sector wind-sector-red" d="M32 91 A104 104 0 0 0 32 169 L38 167 A99 99 0 0 1 38 93 Z"/><path class="wind-sector wind-sector-mint" d="M130 130 233 118 A104 104 0 0 1 233 145 Z"/><path class="wind-sector wind-sector-yellow" d="M233 118 A104 104 0 0 1 233 145 L182 138 A52 52 0 0 0 182 122 Z"/><path class="wind-sector wind-sector-mint" d="M130 130 84 216 A104 104 0 0 1 76 207 Z"/></g><g class="wind-percentages"><text x="202" y="53">29,7%</text><text x="189" y="76">23,8%</text><text x="173" y="99">17,8%</text><text x="157" y="119">11,9%</text><text x="153" y="141">5,94%</text></g><g class="wind-directions"><text x="130" y="13">NORTH</text><text x="248" y="134">EAST</text><text x="130" y="252">SOUTH</text><text x="12" y="134">WEST</text></g><circle class="wind-center" cx="130" cy="130" r="5"/></svg></div><div class="wind-legend"><span><i class="wind-legend-mint"></i>0,5–2,1</span><span><i class="wind-legend-yellow"></i>2,1–3,6</span><span><i class="wind-legend-red"></i>3,6–5,7 m/s</span></div><div class="wind-stats"><div><small>Arah dominan (asal)</small><b>Barat</b></div><div><small>Frekuensi dominan</small><b class="wind-number">29,5%</b></div><div><small>Calm (&lt;0,5 m/s)</small><b>12,1%</b></div><div><small>Musim</small><b class="wind-number">Barat</b></div></div><p class="wind-note">*Data divalidasi dari pos pengamatan maritim Teluk Lampung. Digunakan untuk pemodelan arah hempasan gelombang tsunami pesisir Desa Batu Menyan.</p></section>`;
    const windrose = panel.querySelector<HTMLElement>(".windrose");
    if (windrose) {
      windrose.innerHTML = `<img src="" alt="Windrose Januari" style="display:none" />`;
      windrose.dataset.loading = "true";
    }
    const windStats = panel.querySelector(".wind-stats");
    if (windStats) {
      windStats.querySelectorAll<HTMLElement>("div b").forEach((value) => { value.textContent = "—"; });
      [
        ["Tinggi Gelombang", "—"],
        ["Periode", "—"],
      ].forEach(([label, value]) => {
        const item = document.createElement("div");
        item.innerHTML = `<small>${label}</small><b>${value}</b>`;
        windStats.appendChild(item);
      });
    }
    const loadWindrose = async (monthIndex: number) => {
      const image = panel.querySelector<HTMLImageElement>(".windrose img");
      const statValues = panel.querySelectorAll<HTMLElement>(".wind-stats > div b");
      try {
        const response = await fetch(`/api/windrose?month=${monthIndex}`, { cache: "no-store" });
        if (!response.ok) {
          if (image) { image.removeAttribute("src"); image.style.display = "none"; }
          if (windrose) windrose.dataset.empty = "true";
          if (windrose) delete windrose.dataset.loading;
          statValues.forEach((value) => { value.textContent = "—"; });
          return;
        }
        const data = await response.json() as { svgUrl: string; dominantDirection: string; dominantFrequency: string; calm: string; season: string; waveHeight: string; period: string };
        if (image) { image.src = `${data.svgUrl}&v=${Date.now()}`; image.alt = `Windrose ${months[monthIndex - 1]}`; image.style.display = "block"; }
        if (windrose) delete windrose.dataset.empty;
        if (windrose) delete windrose.dataset.loading;
        const values = [data.dominantDirection, data.dominantFrequency, data.calm, data.season, data.waveHeight, data.period];
        statValues.forEach((value, index) => { value.textContent = values[index] ?? "—"; });
      } catch {
        if (image) { image.removeAttribute("src"); image.style.display = "none"; }
        if (windrose) windrose.dataset.empty = "true";
        if (windrose) delete windrose.dataset.loading;
        statValues.forEach((value) => { value.textContent = "—"; });
      }
    };
    const months = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
    void loadWindrose(1);
    panel.querySelectorAll<HTMLButtonElement>(".wind-month").forEach((button, index) => button.addEventListener("click", () => {
      panel.querySelectorAll(".wind-month").forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
      const month = button.dataset.month ?? "Jan";
      panel.querySelector(".wind-active-month")!.textContent = `Bulan Aktif: ${month}`;
      panel.querySelector(".wind-card-head h3")!.textContent = `WINDROSE – ${month.toUpperCase()}`;
      void loadWindrose(index + 1);
    }));
    dashboard.appendChild(panel);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", installMobileMapTools);
  else installMobileMapTools();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", installWindPanel);
  else installWindPanel();
  new MutationObserver(installMobileMapTools).observe(document.documentElement, { childList: true, subtree: true });
  new MutationObserver(installWindPanel).observe(document.documentElement, { childList: true, subtree: true });
}
