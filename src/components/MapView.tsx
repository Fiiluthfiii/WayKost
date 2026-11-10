"use client";

import { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { DatasetMeta } from "@/lib/types";
import { categoryIconKey, type CategoryIconKey } from "@/lib/category";

export type FocusRequest = { id: string; n: number } | null;
type Props = { datasets: DatasetMeta[]; visible: Record<string, boolean>; focus: FocusRequest; basemap: "street" | "satellite"; center?: [number, number] };

// Peta dasar OpenStreetMap. Untuk produksi trafik tinggi, pakai penyedia tile sendiri
// (MapTiler, Stadia, OpenFreeMap, dsb.) sesuai kebijakan tile OSM.
function tileUrlFor(basemap: "street" | "satellite") {
  return basemap === "street"
    ? "https://tile.openstreetmap.org/{z}/{x}/{y}.png"
    : "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
}

function styleFor(basemap: "street" | "satellite"): maplibregl.StyleSpecification {
  return {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: [tileUrlFor(basemap)],
      tileSize: 256,
      attribution: "© OpenStreetMap contributors",
    },
  },
  layers: [{ id: "osm", type: "raster", source: "osm" }],
  };
}

const DEFAULT_PIN = "#e53935";
const DEFAULT_POLY = "#3b82f6";
const DEFAULT_LINE = "#f57c00";
const HEX = /^#[0-9a-f]{6}$/i;
const PIN_IMG = "pinimg-";
const CATEGORY_IMG = "catimg-";

// ---------- Filter jenis geometri (Multi* ikut terbaca sebagai versi tunggalnya) ----------
const F_POINT = ["match", ["geometry-type"], ["Point", "MultiPoint"], true, false] as maplibregl.FilterSpecification;
const F_LINE = ["match", ["geometry-type"], ["LineString", "MultiLineString"], true, false] as maplibregl.FilterSpecification;
const F_POLY = ["match", ["geometry-type"], ["Polygon", "MultiPolygon"], true, false] as maplibregl.FilterSpecification;

const layerIds = (id: string) => ({
  polyFill: `poly-fill-${id}`,
  polyLine: `poly-line-${id}`,
  lineCase: `line-case-${id}`,
  lineMain: `line-main-${id}`,
  lineHit: `line-hit-${id}`,
  pin: `pin-${id}`,
});
const ALL_KEYS = ["polyFill", "polyLine", "lineCase", "lineMain", "lineHit", "pin"] as const;

// ---------- Ikon pin (digambar dengan canvas, satu gambar per warna) ----------
function drawPin(color: string): ImageData | null {
  const W = 60, H = 80;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.beginPath();
  ctx.moveTo(30, 76);
  ctx.bezierCurveTo(30, 76, 6, 50, 6, 30);
  ctx.arc(30, 30, 24, Math.PI, 0, false);
  ctx.bezierCurveTo(54, 50, 30, 76, 30, 76);
  ctx.closePath();

  ctx.shadowColor = "rgba(0,0,0,0.35)";
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = color;
  ctx.fill();

  ctx.shadowColor = "transparent";
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(30, 30, 9, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();

  return ctx.getImageData(0, 0, W, H);
}

function addPinImage(map: maplibregl.Map, name: string, color: string) {
  if (map.hasImage(name)) return;
  const img = drawPin(color);
  if (img) map.addImage(name, img, { pixelRatio: 2 });
}

function ensurePin(map: maplibregl.Map, color: string) {
  addPinImage(map, PIN_IMG + color, color);
}

function drawCategoryIcon(key: CategoryIconKey, color: string): ImageData | null {
  const canvas = document.createElement("canvas"); canvas.width = 72; canvas.height = 88;
  const ctx = canvas.getContext("2d"); if (!ctx) return null;
  ctx.beginPath(); ctx.moveTo(36, 84); ctx.bezierCurveTo(36, 84, 8, 55, 8, 34); ctx.arc(36, 34, 28, Math.PI, 0); ctx.bezierCurveTo(64, 55, 36, 84, 36, 84); ctx.closePath();
  ctx.fillStyle = color; ctx.shadowColor = "rgba(0,0,0,.3)"; ctx.shadowBlur = 5; ctx.fill();
  ctx.shadowColor = "transparent"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.stroke(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.4;
  ctx.save(); ctx.translate(36, 34); ctx.beginPath();
  if (key === "beach") {
    // Payung pantai: kanopi melengkung, tiang, dan ujung pegangan.
    ctx.moveTo(-15, -1); ctx.quadraticCurveTo(0, -14, 15, -1);
    ctx.quadraticCurveTo(11, 3, 7, -1); ctx.quadraticCurveTo(3, 3, 0, -1);
    ctx.quadraticCurveTo(-4, 3, -8, -1); ctx.quadraticCurveTo(-12, 3, -15, -1);
    ctx.moveTo(0, -1); ctx.lineTo(0, 13); ctx.quadraticCurveTo(0, 16, 4, 16);
  }
  if (key === "pier") {
    // Jangkar: cincin kepala, batang vertikal, dan dua lengan melengkung.
    ctx.arc(0, -9, 4, 0, Math.PI * 2);
    ctx.moveTo(0, -5); ctx.lineTo(0, 11);
    ctx.moveTo(-12, 5); ctx.quadraticCurveTo(-8, 15, 0, 15); ctx.quadraticCurveTo(8, 15, 12, 5);
    ctx.moveTo(-12, 5); ctx.lineTo(-7, 5); ctx.moveTo(12, 5); ctx.lineTo(7, 5);
  }
  if (key === "island") { ctx.moveTo(-15, 8); ctx.quadraticCurveTo(-4, -4, 3, 4); ctx.quadraticCurveTo(10, -5, 16, 8); ctx.closePath(); ctx.moveTo(-7, 4); ctx.lineTo(-2, -10); ctx.lineTo(3, 4); }
  if (key === "village-office") { ctx.moveTo(-14, -1); ctx.lineTo(0, -13); ctx.lineTo(14, -1); ctx.moveTo(-10, -2); ctx.lineTo(-10, 12); ctx.lineTo(10, 12); ctx.lineTo(10, -2); ctx.moveTo(-3, 12); ctx.lineTo(-3, 3); ctx.lineTo(3, 3); ctx.lineTo(3, 12); }
  if (key === "waterfall") { ctx.moveTo(-12, -12); ctx.lineTo(-12, -3); ctx.bezierCurveTo(-12, 2, -8, 3, -8, 8); ctx.bezierCurveTo(-8, 13, -4, 14, -4, 17); ctx.moveTo(0, -12); ctx.lineTo(0, -2); ctx.bezierCurveTo(0, 3, 4, 4, 4, 9); ctx.bezierCurveTo(4, 14, 8, 15, 8, 17); ctx.moveTo(-16, 17); ctx.quadraticCurveTo(0, 10, 16, 17); }
  ctx.stroke(); ctx.restore(); return ctx.getImageData(0, 0, 72, 88);
}

function categoryImageName(key: CategoryIconKey, color: string) { return `${CATEGORY_IMG}${key.replace("-", "_")}-${color.toLowerCase()}`; }
function ensureCategoryIcon(map: maplibregl.Map, key: CategoryIconKey, color: string) { const name = categoryImageName(key, color); if (!map.hasImage(name)) { const image = drawCategoryIcon(key, color); if (image) map.addImage(name, image, { pixelRatio: 2 }); } }

class CompassControl implements maplibregl.IControl {
  private map?: maplibregl.Map;
  private container?: HTMLElement;
  private dial?: HTMLElement;

  onAdd(map: maplibregl.Map) {
    this.map = map;
    this.container = document.createElement("div");
    this.container.className = "maplibregl-ctrl map-compass";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "map-compass-button";
    button.title = "Kembalikan arah utara";
    button.setAttribute("aria-label", "Kembalikan arah utara");
    this.dial = document.createElement("span");
    this.dial.className = "map-compass-dial";
    this.dial.innerHTML = '<b class="compass-n">N</b><b class="compass-e">E</b><b class="compass-s">S</b><b class="compass-w">W</b><i class="compass-arrow"></i>';
    button.appendChild(this.dial);
    button.addEventListener("click", this.resetNorth);
    this.container.appendChild(button);
    map.on("rotate", this.update);
    this.update();
    return this.container;
  }

  onRemove() {
    this.map?.off("rotate", this.update);
    this.container?.querySelector("button")?.removeEventListener("click", this.resetNorth);
    this.container?.remove();
    this.map = undefined;
    this.container = undefined;
    this.dial = undefined;
  }

  private update = () => {
    if (this.dial && this.map) this.dial.style.transform = `rotate(${-this.map.getBearing()}deg)`;
  };

  private resetNorth = () => {
    this.map?.resetNorth({ duration: 400 });
  };
}

// ---------- Popup ----------
const HIDDEN_KEYS = new Set([
  "color", "status_color", "depth_min", "depth_max", "label", "status",
]);

function formatLength(m: number) {
  return m >= 1000
    ? `${(m / 1000).toLocaleString("id-ID", { maximumFractionDigits: 2 })} km`
    : `${Math.round(m).toLocaleString("id-ID")} m`;
}

function humanKey(k: string) {
  return k.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function photoUrls(props: Record<string, any>, stored: string[] = []) {
  const raw = props.gallery ?? props.galeri ?? props.photos ?? props.images ?? props.foto_urls ?? props.image_urls;
  const values = Array.isArray(raw)
    ? raw.map(String).filter(Boolean)
    : typeof raw === "string"
      ? (() => { try { const parsed = JSON.parse(raw); return Array.isArray(parsed) ? parsed.map(String).filter(Boolean) : raw.split(/[|,]/).map((x: string) => x.trim()).filter(Boolean); } catch { return raw.split(/[|,]/).map((x: string) => x.trim()).filter(Boolean); } })()
      : [];
  const single = [props.foto, props.photo, props.image, props.image_url, props.foto_url].find((value) => value);
  if (single && !values.includes(String(single))) values.unshift(String(single));
  return [...stored, ...values.filter((value) => !stored.includes(value))];
}

function geometryIcon(type: string) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  if (type.includes("Point")) {
    svg.innerHTML = '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>';
  } else if (type.includes("Line")) {
    svg.innerHTML = '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="m7.5 16.5 9-9"/>';
  } else {
    svg.innerHTML = '<path d="m5 5 12-1 3 8-7 8-9-4Z"/><path d="m5 5 8 5 7 2M13 10l-1 10"/>';
  }
  return svg;
}

function popupContent(
  d: DatasetMeta,
  props: Record<string, any>,
  geomType: string,
  at: [number, number]
) {
  const root = document.createElement("div");
  root.className = "popup";

  const propText = (...keys: string[]) => {
    const key = keys.find((candidate) => props[candidate] !== undefined && props[candidate] !== null && String(props[candidate]).trim() !== "");
    return key ? String(props[key]) : "";
  };

  const isBathymetry = !!d.depthStats || /batimetri|kedalaman/i.test(`${d.name} ${d.category}`) || props.depth_min !== undefined || props.depth_max !== undefined;
  if (isBathymetry) {
    const minDepth = Number(props.depth_min); const maxDepth = Number(props.depth_max);
    const range = props.label ? String(props.label) : Number.isFinite(minDepth) && Number.isFinite(maxDepth) ? `${minDepth.toFixed(2)} - ${maxDepth.toFixed(2)} m` : propText("kedalaman", "depth", "depth_m");
    const status = propText("status");
    const center = `${at[1].toFixed(5)},  ${at[0].toFixed(5)}`;
    root.className = "popup bathymetry-popup";
    const header = document.createElement("div"); header.className = "bathymetry-popup-header";
    const badge = document.createElement("span"); badge.className = "bathymetry-popup-badge"; badge.textContent = "◉  BATIMETRI & KEDALAMAN LAUT";
    const title = document.createElement("strong"); title.className = "bathymetry-popup-title"; title.textContent = String(props._name || d.name);
    header.append(badge, title); root.appendChild(header);
    const card = document.createElement("div"); card.className = "bathymetry-range-card";
    const label = document.createElement("span"); label.className = "bathymetry-range-label"; label.textContent = "RENTANG KEDALAMAN ISOBATH";
    const rangeValue = document.createElement("strong"); rangeValue.className = "bathymetry-range-value"; rangeValue.textContent = range || "Data kedalaman tidak tersedia";
    card.append(label, rangeValue);
    if (status) { const statusBadge = document.createElement("b"); statusBadge.className = "bathymetry-status"; statusBadge.textContent = status; card.appendChild(statusBadge); }
    if (Number.isFinite(maxDepth)) {
      const scaleMin = Number.isFinite(d.depthStats?.min) ? d.depthStats!.min : Math.max(0, minDepth || 0);
      const scaleMax = Number.isFinite(d.depthStats?.max) ? d.depthStats!.max : maxDepth;
      const markerPosition = scaleMax > scaleMin ? Math.min(100, Math.max(0, ((maxDepth - scaleMin) / (scaleMax - scaleMin)) * 100)) : 100;
      const scale = document.createElement("div"); scale.className = "bathymetry-scale";
      const marker = document.createElement("i"); marker.className = "bathymetry-scale-marker"; marker.style.left = `${markerPosition}%`; scale.appendChild(marker); card.appendChild(scale);
      const scaleLabels = document.createElement("div"); scaleLabels.className = "bathymetry-scale-labels";
      [
        `${scaleMin.toFixed(1)}m (Dangkal)`,
        `${((scaleMin + scaleMax) / 2).toFixed(1)}m (Sedang)`,
        `${scaleMax.toFixed(1)}m (Dalam)`,
      ].forEach((text) => { const item = document.createElement("span"); item.textContent = text; scaleLabels.appendChild(item); });
      card.appendChild(scaleLabels);
    }
    root.appendChild(card);
    const coord = document.createElement("div"); coord.className = "bathymetry-coordinate"; const coordLabel = document.createElement("span"); coordLabel.textContent = "KOORDINAT FITUR"; const coordValue = document.createElement("b"); coordValue.textContent = center; coord.append(coordLabel, coordValue); root.appendChild(coord);
    return root;
  }

  const isPier = /dermaga/i.test(`${d.name} ${d.category} ${propText("jenis", "type", "kategori")}`);
  if (isPier && geomType.includes("Point")) {
    const title = String(props._name || d.name);
    const subtitle = propText("jenis_layanan", "layanan", "unit", "subkategori");
    const status = propText("status", "operasional", "jam_operasional", "jam_buka");
    const depth = propText("kedalaman", "depth", "depth_m", "kedalaman_m");
    const type = propText("jenis", "type", "kategori");
    const address = propText("alamat", "address", "lokasi", "location");
    const plusCode = propText("plus_code", "pluscode", "plus code");
    const gallery = photoUrls(props, d.photos);
    const photo = "";
    root.className = "popup pier-popup";
    const header = document.createElement("div"); header.className = "pier-popup-header";
    const badge = document.createElement("span"); badge.className = "pier-popup-badge"; badge.textContent = "⚓  DERMAGA";
    const heading = document.createElement("strong"); heading.className = "pier-popup-title"; heading.textContent = title;
    const sub = document.createElement("div"); sub.className = "pier-popup-subtitle"; sub.textContent = subtitle || type || d.category;
    header.append(badge, heading); if (subtitle) header.appendChild(sub); root.appendChild(header);

    const tabs = document.createElement("div"); tabs.className = "pier-popup-tabs";
    const detailTab = document.createElement("button"); detailTab.className = "active"; detailTab.textContent = "◉  Detail Informasi";
    const galleryTab = document.createElement("button"); galleryTab.textContent = `▧  Galeri Foto${gallery.length ? `  ${gallery.length}` : ""}`;
    tabs.append(detailTab, galleryTab); root.appendChild(tabs);
    const detailView = document.createElement("div"); detailView.className = "pier-popup-view active";

    const strip = document.createElement("div"); strip.className = "pier-popup-strip";
    for (const [label, value] of [["Status", status], ["Kedalaman", depth], ["Jenis", type]]) {
      if (!value) continue;
      const item = document.createElement("span"); const itemLabel = document.createElement("b"); itemLabel.textContent = `${label} `; item.append(itemLabel, document.createTextNode(value)); strip.appendChild(item);
    }
    if (strip.childElementCount) detailView.appendChild(strip);
    const details = document.createElement("div"); details.className = "pier-popup-details";
    const addDetail = (label: string, value: string) => { if (!value) return; const row = document.createElement("div"); row.className = "pier-popup-detail"; const key = document.createElement("span"); key.textContent = label; const content = document.createElement("b"); content.textContent = value; row.append(key, content); details.appendChild(row); };
    addDetail("Nama", title); addDetail("Alamat", address); addDetail("Plus Code", plusCode); addDetail("Koordinat", `${at[1].toFixed(5)}, ${at[0].toFixed(5)}`);
    detailView.appendChild(details);
    const galleryView = document.createElement("div"); galleryView.className = "pier-popup-view pier-popup-gallery-view";
    if (gallery.length) {
      const galleryHero = document.createElement("div"); galleryHero.className = "pier-popup-gallery-hero";
      const heroImage = document.createElement("img"); heroImage.alt = `Foto ${title}`;
      const caption = document.createElement("b"); caption.className = "pier-popup-gallery-caption";
      const thumbs = document.createElement("div"); thumbs.className = "pier-popup-gallery-thumbs";
      let currentPhoto = 0;
      const renderPhoto = () => { heroImage.src = gallery[currentPhoto]; caption.textContent = `${title} · Foto ${currentPhoto + 1} dari ${gallery.length}`; thumbs.querySelectorAll("button").forEach((button, index) => button.classList.toggle("active", index === currentPhoto)); };
      if (gallery.length > 1) {
        const previous = document.createElement("button"); previous.className = "pier-popup-gallery-arrow previous"; previous.textContent = "‹"; previous.addEventListener("click", () => { currentPhoto = (currentPhoto - 1 + gallery.length) % gallery.length; renderPhoto(); });
        const next = document.createElement("button"); next.className = "pier-popup-gallery-arrow next"; next.textContent = "›"; next.addEventListener("click", () => { currentPhoto = (currentPhoto + 1) % gallery.length; renderPhoto(); });
        galleryHero.append(previous, next);
      }
      galleryHero.append(heroImage, caption); galleryView.appendChild(galleryHero);
      const photoLabel = document.createElement("small"); photoLabel.className = "pier-popup-gallery-label"; photoLabel.textContent = "PILIH FOTO DERMAGA"; galleryView.appendChild(photoLabel);
      gallery.forEach((url, index) => { const button = document.createElement("button"); const image = document.createElement("img"); image.src = url; image.alt = `Foto ${index + 1} ${title}`; button.appendChild(image); button.addEventListener("click", () => { currentPhoto = index; renderPhoto(); }); thumbs.appendChild(button); });
      galleryView.appendChild(thumbs); renderPhoto();
    } else {
      const empty = document.createElement("div"); empty.className = "pier-popup-gallery-empty"; empty.textContent = "Foto dermaga belum ditambahkan oleh admin."; galleryView.appendChild(empty);
    }
    const actions = document.createElement("div"); actions.className = "pier-popup-actions";
    const route = document.createElement("button"); route.className = "pier-popup-route"; route.textContent = "➤  Menuju Lokasi"; route.addEventListener("click", () => window.dispatchEvent(new CustomEvent("map-focus-coordinate", { detail: { at } })));
    actions.appendChild(route);
    if (photo) { const photoButton = document.createElement("a"); photoButton.className = "pier-popup-photo"; photoButton.href = photo; photoButton.target = "_blank"; photoButton.rel = "noreferrer"; photoButton.textContent = "▧  Lihat Foto"; actions.appendChild(photoButton); }
    const back = document.createElement("button"); back.className = "pier-popup-photo"; back.textContent = "‹  Kembali ke Detail"; back.addEventListener("click", () => detailTab.click());
    actions.appendChild(back); root.append(detailView, galleryView, actions);
    const showView = (view: "detail" | "gallery") => { const isGallery = view === "gallery"; detailTab.classList.toggle("active", !isGallery); galleryTab.classList.toggle("active", isGallery); detailView.classList.toggle("active", !isGallery); galleryView.classList.toggle("active", isGallery); back.style.display = isGallery ? "inline-flex" : "none"; };
    detailTab.addEventListener("click", () => showView("detail")); galleryTab.addEventListener("click", () => showView("gallery")); showView("detail");
    return root;
  }

  const isVillageOffice = /kantor desa|balai desa/i.test(`${d.name} ${d.category} ${propText("jenis", "type", "kategori")}`);
  if (isVillageOffice && geomType.includes("Point")) {
    const title = String(props._name || d.name);
    const subtitle = propText("layanan", "jenis_layanan", "unit", "subkategori", "lokasi", "location");
    const address = propText("alamat", "address", "lokasi", "location");
    const phone = propText("telepon", "phone", "no_telp", "nomor_telepon", "whatsapp", "wa");
    const website = propText("website", "web", "url", "situs");
    const category = propText("kategori", "jenis", "type") || d.category;
    const plusCode = propText("plus_code", "pluscode", "plus code");
    const gallery = photoUrls(props, d.photos);
    root.className = "popup village-popup";
    const header = document.createElement("div"); header.className = "village-popup-header";
    const badge = document.createElement("span"); badge.className = "village-popup-badge"; badge.textContent = "KANTOR DESA";
    const titleNode = document.createElement("strong"); titleNode.className = "village-popup-title"; titleNode.textContent = title;
    const sub = document.createElement("div"); sub.className = "village-popup-subtitle"; sub.textContent = subtitle || category;
    header.append(badge, titleNode, sub); root.appendChild(header);
    const tabs = document.createElement("div"); tabs.className = "pier-popup-tabs village-popup-tabs";
    const detailTab = document.createElement("button"); detailTab.className = "active"; detailTab.textContent = "◉  Detail Informasi";
    const galleryTab = document.createElement("button"); galleryTab.textContent = `▧  Galeri Foto${gallery.length ? `  ${gallery.length}` : ""}`;
    tabs.append(detailTab, galleryTab); root.appendChild(tabs);
    const detailView = document.createElement("div"); detailView.className = "village-popup-view active";
    const details = document.createElement("div"); details.className = "village-popup-details";
    const addDetail = (label: string, value: string, link = false) => { if (!value) return; const row = document.createElement("div"); row.className = "village-popup-detail"; const key = document.createElement("span"); key.textContent = label; const content = link ? document.createElement("a") : document.createElement("b"); content.textContent = value; if (link) { (content as HTMLAnchorElement).href = value.startsWith("http") ? value : `https://${value}`; (content as HTMLAnchorElement).target = "_blank"; (content as HTMLAnchorElement).rel = "noreferrer"; } row.append(key, content); details.appendChild(row); };
    addDetail("Nama", title); addDetail("Alamat", address); addDetail("Telepon", phone); addDetail("Website", website, true); addDetail("Kategori", category); addDetail("Plus Code", plusCode); addDetail("Koordinat", `${at[1].toFixed(5)}, ${at[0].toFixed(5)}`);
    detailView.appendChild(details);
    const galleryView = document.createElement("div"); galleryView.className = "pier-popup-view pier-popup-gallery-view village-gallery-view";
    if (gallery.length) {
      const hero = document.createElement("div"); hero.className = "pier-popup-gallery-hero"; const image = document.createElement("img"); image.alt = `Foto ${title}`; const caption = document.createElement("b"); caption.className = "pier-popup-gallery-caption"; const thumbs = document.createElement("div"); thumbs.className = "pier-popup-gallery-thumbs"; let current = 0;
      const render = () => { image.src = gallery[current]; caption.textContent = `${title} · Foto ${current + 1} dari ${gallery.length}`; thumbs.querySelectorAll("button").forEach((button, index) => button.classList.toggle("active", index === current)); };
      if (gallery.length > 1) { const prev = document.createElement("button"); prev.className = "pier-popup-gallery-arrow previous"; prev.textContent = "‹"; prev.addEventListener("click", () => { current = (current - 1 + gallery.length) % gallery.length; render(); }); const next = document.createElement("button"); next.className = "pier-popup-gallery-arrow next"; next.textContent = "›"; next.addEventListener("click", () => { current = (current + 1) % gallery.length; render(); }); hero.append(prev, next); }
      hero.append(image, caption); galleryView.appendChild(hero); const label = document.createElement("small"); label.className = "pier-popup-gallery-label"; label.textContent = "PILIH FOTO KANTOR DESA"; galleryView.appendChild(label);
      gallery.forEach((url, index) => { const button = document.createElement("button"); const thumb = document.createElement("img"); thumb.src = url; thumb.alt = `Foto ${index + 1} ${title}`; button.appendChild(thumb); button.addEventListener("click", () => { current = index; render(); }); thumbs.appendChild(button); }); galleryView.appendChild(thumbs); render();
    } else { const empty = document.createElement("div"); empty.className = "pier-popup-gallery-empty"; empty.textContent = "Foto kantor desa belum ditambahkan oleh admin."; galleryView.appendChild(empty); }
    const actions = document.createElement("div"); actions.className = "village-popup-actions";
    const route = document.createElement("button"); route.className = "village-popup-route"; route.textContent = "➤  Menuju Lokasi"; route.addEventListener("click", () => window.dispatchEvent(new CustomEvent("map-focus-coordinate", { detail: { at } })));
    actions.appendChild(route);
    if (website) { const portal = document.createElement("a"); portal.className = "village-popup-portal"; portal.href = website.startsWith("http") ? website : `https://${website}`; portal.target = "_blank"; portal.rel = "noreferrer"; portal.textContent = "↗  Portal Desa"; actions.appendChild(portal); }
    const back = document.createElement("button"); back.className = "village-popup-portal"; back.textContent = "‹  Kembali ke Detail"; back.addEventListener("click", () => detailTab.click()); actions.insertBefore(back, actions.firstChild);
    root.append(detailView, galleryView, actions);
    const showView = (view: "detail" | "gallery") => { const isGallery = view === "gallery"; detailTab.classList.toggle("active", !isGallery); galleryTab.classList.toggle("active", isGallery); detailView.classList.toggle("active", !isGallery); galleryView.classList.toggle("active", isGallery); back.style.display = isGallery ? "inline-flex" : "none"; };
    detailTab.addEventListener("click", () => showView("detail")); galleryTab.addEventListener("click", () => showView("gallery")); showView("detail"); return root;
  }

  const isTourism = /wisata|pantai|pulau/i.test(`${d.name} ${d.category} ${propText("jenis", "type", "kategori")}`);
  if (isTourism) {
    const header = document.createElement("div");
    header.className = "tourism-popup-header";
    const icon = document.createElement("span");
    icon.className = "tourism-popup-icon";
    icon.appendChild(geometryIcon(geomType));
    const heading = document.createElement("div");
    const title = document.createElement("strong");
    title.className = "tourism-popup-title";
    title.textContent = String(props._name || d.name);
    const subtitle = document.createElement("div");
    subtitle.className = "tourism-popup-subtitle";
    subtitle.textContent = propText("jenis", "type", "kategori") || d.category;
    heading.append(title, subtitle);
    header.append(icon, heading);
    root.appendChild(header);
    const gallery = photoUrls(props, d.photos);
    const tabs = document.createElement("div"); tabs.className = "pier-popup-tabs tourism-popup-tabs";
    const detailTab = document.createElement("button"); detailTab.className = "active"; detailTab.textContent = "◉  Detail Informasi";
    const galleryTab = document.createElement("button"); galleryTab.textContent = `▧  Galeri Foto${gallery.length ? `  ${gallery.length}` : ""}`;
    tabs.append(detailTab, galleryTab); root.appendChild(tabs);
    const detailView = document.createElement("div"); detailView.className = "pier-popup-view active";

    const body = document.createElement("div");
    body.className = "tourism-popup-body";
    const cards = document.createElement("div");
    cards.className = "tourism-popup-cards";
    const addMini = (label: string, value: string, tone: string) => {
      if (!value) return;
      const card = document.createElement("div");
      card.className = `tourism-mini-card ${tone}`;
      const caption = document.createElement("span");
      caption.textContent = label;
      const content = document.createElement("b");
      content.textContent = value;
      card.append(caption, content);
      cards.appendChild(card);
    };
    addMini("Nama Destinasi:", String(props._name || d.name), "blue");
    addMini("Jenis Wisata:", propText("jenis", "type", "kategori") || d.category, "green");
    body.appendChild(cards);

    const address = propText("alamat", "address", "lokasi", "location");
    if (address) {
      const addressCard = document.createElement("div");
      addressCard.className = "tourism-address-card";
      const label = document.createElement("b");
      label.textContent = "⌖  ALAMAT LOKASI:";
      const value = document.createElement("p");
      value.textContent = address;
      addressCard.append(label, value);
      body.appendChild(addressCard);
    }

    const coordinateCard = document.createElement("div");
    coordinateCard.className = "tourism-coordinate-card";
    const coordinateLabel = document.createElement("span");
    coordinateLabel.textContent = "Koordinat Presisi:";
    const coordinateValue = document.createElement("b");
    coordinateValue.textContent = `${at[1].toFixed(5)},  ${at[0].toFixed(5)}`;
    coordinateCard.append(coordinateLabel, coordinateValue);
    body.appendChild(coordinateCard);
    detailView.appendChild(body);
    const galleryView = document.createElement("div"); galleryView.className = "pier-popup-view pier-popup-gallery-view";
    if (gallery.length) {
      const hero = document.createElement("div"); hero.className = "pier-popup-gallery-hero"; const image = document.createElement("img"); image.alt = `Foto ${String(props._name || d.name)}`; const caption = document.createElement("b"); caption.className = "pier-popup-gallery-caption"; const thumbs = document.createElement("div"); thumbs.className = "pier-popup-gallery-thumbs"; let current = 0;
      const render = () => { image.src = gallery[current]; caption.textContent = `${String(props._name || d.name)} · Foto ${current + 1} dari ${gallery.length}`; thumbs.querySelectorAll("button").forEach((button, index) => button.classList.toggle("active", index === current)); };
      if (gallery.length > 1) { const prev = document.createElement("button"); prev.className = "pier-popup-gallery-arrow previous"; prev.textContent = "‹"; prev.addEventListener("click", () => { current = (current - 1 + gallery.length) % gallery.length; render(); }); const next = document.createElement("button"); next.className = "pier-popup-gallery-arrow next"; next.textContent = "›"; next.addEventListener("click", () => { current = (current + 1) % gallery.length; render(); }); hero.append(prev, next); }
      hero.append(image, caption); galleryView.appendChild(hero); const label = document.createElement("small"); label.className = "pier-popup-gallery-label"; label.textContent = "PILIH FOTO LOKASI"; galleryView.appendChild(label);
      gallery.forEach((url, index) => { const button = document.createElement("button"); const thumb = document.createElement("img"); thumb.src = url; thumb.alt = `Foto ${index + 1}`; button.appendChild(thumb); button.addEventListener("click", () => { current = index; render(); }); thumbs.appendChild(button); }); galleryView.appendChild(thumbs); render();
    } else { const empty = document.createElement("div"); empty.className = "pier-popup-gallery-empty"; empty.textContent = "Foto lokasi belum ditambahkan oleh admin."; galleryView.appendChild(empty); }

    const action = document.createElement("button");
    action.type = "button";
    action.className = "tourism-route-button";
    action.textContent = "⌁  Menuju Titik";
    action.addEventListener("click", () => window.dispatchEvent(new CustomEvent("map-focus-coordinate", { detail: { at } })));
    const back = document.createElement("button"); back.type = "button"; back.className = "tourism-gallery-back"; back.textContent = "‹  Kembali ke Detail"; back.addEventListener("click", () => detailTab.click());
    const galleryActions = document.createElement("div"); galleryActions.className = "tourism-gallery-actions"; galleryActions.append(back, action);
    root.append(detailView, galleryView, galleryActions);
    const showView = (view: "detail" | "gallery") => { const isGallery = view === "gallery"; detailTab.classList.toggle("active", !isGallery); galleryTab.classList.toggle("active", isGallery); detailView.classList.toggle("active", !isGallery); galleryView.classList.toggle("active", isGallery); back.style.display = isGallery ? "inline-flex" : "none"; };
    detailTab.addEventListener("click", () => showView("detail")); galleryTab.addEventListener("click", () => showView("gallery")); showView("detail");
    return root;
  }

  const kicker = document.createElement("div");
  kicker.className = "popup-kicker";
  kicker.textContent = d.category;
  root.appendChild(kicker);

  const title = document.createElement("strong");
  title.className = "popup-title";
  title.textContent = String(props._name || d.name);
  root.appendChild(title);

  if (props._name) {
    const sub = document.createElement("div");
    sub.className = "popup-sub";
    sub.textContent = d.name;
    root.appendChild(sub);
  }

  const line = (k: string, v: string) => {
    const p = document.createElement("div");
    p.className = "popup-row";
    const key = document.createElement("span");
    key.textContent = k;
    key.className = "popup-key";
    const value = document.createElement("span");
    value.className = "popup-value";
    value.textContent = v;
    p.append(key, value);
    root.appendChild(p);
  };

  if (props.label) {
    line("Kedalaman", String(props.label));
    if (props.status) {
      const badge = document.createElement("span");
      badge.className = "badge";
      badge.style.background = props.status_color || props.color || "#666";
      badge.textContent = String(props.status);
      const wrap = document.createElement("div");
      wrap.className = "popup-row";
      const key = document.createElement("span");
      key.className = "popup-key";
      key.textContent = "Status";
      wrap.append(key, badge);
      root.appendChild(wrap);
    }
  } else {
    let shown = 0;
    for (const [k, v] of Object.entries(props)) {
      if (k.startsWith("_") || HIDDEN_KEYS.has(k)) continue;
      if (v === null || v === undefined || String(v).trim() === "") continue;
      if (shown >= 8) break;
      line(humanKey(k), String(v));
      shown++;
    }
  }

  if (geomType.includes("Line") && Number(props._length_m) > 0) {
    line("Panjang", formatLength(Number(props._length_m)));
  }
  if (geomType.includes("Point")) {
    line("Koordinat", `${at[1].toFixed(5)}, ${at[0].toFixed(5)}`);
  }
  return root;
}

// ---------- Layer ----------
function setVisibility(map: maplibregl.Map, id: string, show: boolean) {
  const ids = layerIds(id);
  for (const key of ALL_KEYS) {
    if (map.getLayer(ids[key])) {
      map.setLayoutProperty(ids[key], "visibility", show ? "visible" : "none");
    }
  }
}

/** Susun urutan tumpukan: poligon di bawah, garis di tengah, pin paling atas. */
function restack(map: maplibregl.Map, order: string[]) {
  const groups: (keyof ReturnType<typeof layerIds>)[][] = [
    ["polyFill", "polyLine"],
    ["lineCase", "lineMain", "lineHit"],
    ["pin"],
  ];
  for (const group of groups) {
    for (const id of order) {
      const ids = layerIds(id);
      for (const key of group) if (map.getLayer(ids[key])) map.moveLayer(ids[key]);
    }
  }
}

function addLayers(map: maplibregl.Map, d: DatasetMeta, data: any) {
  const src = `src-${d.id}`;
  const ids = layerIds(d.id);

  // siapkan gambar pin untuk setiap warna yang dipakai titik
  const feats: any[] = Array.isArray(data?.features) ? data.features : [];
  const colors = new Set<string>([DEFAULT_PIN]);
  for (const f of feats) {
    const t = f?.geometry?.type;
    const c = f?.properties?.color;
    if ((t === "Point" || t === "MultiPoint") && typeof c === "string" && HEX.test(c)) {
      colors.add(c.toLowerCase());
    }
  }
  colors.forEach((c) => ensurePin(map, c));
  const categoryKey = categoryIconKey(d.category);
  if (categoryKey) {
    for (const color of colors) ensureCategoryIcon(map, categoryKey, color);
  }

  map.addSource(src, { type: "geojson", data });

  // Poligon
  map.addLayer({
    id: ids.polyFill,
    type: "fill",
    source: src,
    filter: F_POLY,
    paint: {
      "fill-color": ["coalesce", ["get", "color"], DEFAULT_POLY] as maplibregl.ExpressionSpecification,
      "fill-opacity": ["coalesce", ["get", "fill-opacity"], 0.6] as maplibregl.ExpressionSpecification,
    },
  });
  map.addLayer({
    id: ids.polyLine,
    type: "line",
    source: src,
    filter: F_POLY,
    paint: { "line-color": "#ffffff", "line-width": 0.6, "line-opacity": 0.8 },
  });

  // Garis: casing putih di bawah, garis berwarna di atas, lapisan transparan lebar untuk area klik
  const lineLayout: maplibregl.LineLayerSpecification["layout"] = { "line-cap": "round", "line-join": "round" };
  map.addLayer({
    id: ids.lineCase,
    type: "line",
    source: src,
    filter: F_LINE,
    layout: lineLayout,
    paint: {
      "line-color": "#ffffff",
      "line-opacity": 0.9,
      "line-width": ["interpolate", ["linear"], ["zoom"], 8, 3, 14, 6, 18, 10] as maplibregl.ExpressionSpecification,
    },
  });
  map.addLayer({
    id: ids.lineMain,
    type: "line",
    source: src,
    filter: F_LINE,
    layout: lineLayout,
    paint: {
      "line-color": ["coalesce", ["get", "color"], DEFAULT_LINE] as maplibregl.ExpressionSpecification,
      "line-width": ["interpolate", ["linear"], ["zoom"], 8, 1.5, 14, 3.5, 18, 6] as maplibregl.ExpressionSpecification,
    },
  });
  map.addLayer({
    id: ids.lineHit,
    type: "line",
    source: src,
    filter: F_LINE,
    layout: lineLayout,
    paint: { "line-color": "#000000", "line-opacity": 0.01, "line-width": 16 },
  });

  // Titik: pin
  map.addLayer({
    id: ids.pin,
    type: "symbol",
    source: src,
    filter: F_POINT,
    layout: {
      "icon-image": (categoryKey ? ["concat", CATEGORY_IMG + categoryKey.replace("-", "_") + "-", ["downcase", ["to-string", ["coalesce", ["get", "color"], DEFAULT_PIN]]]] : ["concat", PIN_IMG, ["downcase", ["to-string", ["coalesce", ["get", "color"], DEFAULT_PIN]]]]) as maplibregl.ExpressionSpecification,
      "icon-anchor": "bottom",
      "icon-size": ["interpolate", ["linear"], ["zoom"], 8, 0.7, 13, 1, 18, 1.25] as maplibregl.ExpressionSpecification,
      "icon-allow-overlap": true,
      "icon-ignore-placement": true,
    },
  });
}

export default function MapView({ datasets, visible, focus, basemap, center = [105.2, -5.6] }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const loaded = useRef<string[]>([]); // urutan layer yang sudah ditambahkan
  const loading = useRef(new Set<string>());
  const fitted = useRef(false);
  const owners = useRef(new Map<string, DatasetMeta>()); // id layer interaktif -> dataset
  const datasetsRef = useRef(datasets);
  datasetsRef.current = datasets;
  const visibleRef = useRef(visible);
  visibleRef.current = visible;
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Buat peta sekali
  useEffect(() => {
    if (!el.current) return;
    const map = new maplibregl.Map({
      container: el.current,
      style: styleFor(basemap),
      center, // posisi awal peta
      zoom: 10.5,
    });
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right");
    map.addControl(new CompassControl(), "top-right");
    map.addControl(new maplibregl.ScaleControl({ unit: "metric" }), "bottom-left");

    // Jaga-jaga: buat gambar pin yang belum sempat didaftarkan
    map.on("styleimagemissing", (e) => {
      if (e.id.startsWith(PIN_IMG)) {
        const c = e.id.slice(PIN_IMG.length);
        addPinImage(map, e.id, HEX.test(c) ? c : DEFAULT_PIN);
      } else if (e.id.startsWith(CATEGORY_IMG)) {
        const [keyPart, colorPart] = e.id.slice(CATEGORY_IMG.length).split("-");
        if (["beach", "pier", "island", "village_office"].includes(keyPart) && colorPart) {
          const categoryKey = (keyPart === "village_office" ? "village-office" : keyPart) as CategoryIconKey;
          const color = colorPart;
          const image = drawCategoryIcon(categoryKey, HEX.test(color) ? color : DEFAULT_PIN); if (image) map.addImage(e.id, image, { pixelRatio: 2 });
        }
      }
    });

    const hover = new maplibregl.Popup({ closeButton: false, closeOnClick: false, className: "hover-tip" });
    let clickPopup: maplibregl.Popup | null = null;

    // Cari fitur di bawah kursor; pin diprioritaskan di atas garis, garis di atas poligon.
    const pick = (pt: maplibregl.Point) => {
      const layers = [...owners.current.keys()].filter((id) => map.getLayer(id));
      if (!layers.length) return null;
      const feats = map.queryRenderedFeatures(
        [[pt.x - 4, pt.y - 4], [pt.x + 4, pt.y + 4]],
        { layers }
      );
      if (!feats.length) return null;
      const rank = (id: string) => (id.startsWith("pin-") ? 0 : id.startsWith("line-hit-") ? 1 : 2);
      const best = [...feats].sort((a, b) => rank(a.layer.id) - rank(b.layer.id))[0];
      const ds = owners.current.get(best.layer.id);
      return ds ? { f: best, ds } : null;
    };

    map.on("mousemove", (e) => {
      const hit = pick(e.point);
      map.getCanvas().style.cursor = hit ? "pointer" : "";
      if (!hit) return hover.remove();
      const t = hit.f.geometry.type;
      if (t !== "Point" && t !== "LineString" && t !== "MultiLineString") return hover.remove();
      const p = hit.f.properties ?? {};
      let at: maplibregl.LngLatLike = e.lngLat;
      if (t === "Point") {
        const c = (hit.f.geometry as GeoJSON.Point).coordinates;
        at = [c[0], c[1]];
      }
      hover
        .setOffset(t === "Point" ? [0, -34] : [0, -8])
        .setLngLat(at)
        .setText(String(p._name || hit.ds.name))
        .addTo(map);
    });
    map.on("mouseout", () => hover.remove());

    map.on("click", (e) => {
      const hit = pick(e.point);
      clickPopup?.remove();
      hover.remove();
      if (!hit) return;
      const g = hit.f.geometry;
      let at: [number, number] = [e.lngLat.lng, e.lngLat.lat];
      if (g.type === "Point") {
        const c = g.coordinates;
        at = [c[0], c[1]];
      }
      clickPopup = new maplibregl.Popup({
        maxWidth: "360px",
        offset: g.type === "Point" ? [0, -34] : 8,
      })
        .setLngLat(at)
        .setDOMContent(popupContent(hit.ds, (hit.f.properties ?? {}) as Record<string, any>, g.type, at))
        .addTo(map);
    });

    const resizeMap = () => map.resize();
    const focusCoordinate = (event: Event) => {
      const at = (event as CustomEvent<{ at?: [number, number] }>).detail?.at;
      if (at) map.flyTo({ center: at, zoom: Math.max(map.getZoom(), 15), duration: 700 });
    };
    map.on("load", () => { map.resize(); setReady(true); });
    window.addEventListener("resize", resizeMap);
    window.addEventListener("map-focus-coordinate", focusCoordinate);
    mapRef.current = map;
    const ownersRef = owners.current;
    const loadedRef = loaded.current;
    const loadingRef = loading.current;
    return () => {
      hover.remove();
      clickPopup?.remove();
      map.remove();
      window.removeEventListener("resize", resizeMap);
      window.removeEventListener("map-focus-coordinate", focusCoordinate);
      mapRef.current = null;
      loadedRef.length = 0;
      loadingRef.clear();
      ownersRef.clear();
      fitted.current = false;
      setReady(false);
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const source = map.getSource("osm");
    if (source && "setTiles" in source) {
      (source as maplibregl.RasterTileSource).setTiles([tileUrlFor(basemap)]);
      map.triggerRepaint();
    }
  }, [basemap]);

  // Zoom awal ke gabungan semua layer
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || fitted.current) return;
    const boxes = datasets.map((d) => d.bbox).filter((b): b is [number, number, number, number] => !!b);
    if (!boxes.length) return;
    const b = boxes.reduce((a, c) => [
      Math.min(a[0], c[0]), Math.min(a[1], c[1]), Math.max(a[2], c[2]), Math.max(a[3], c[3]),
    ]);
    map.fitBounds([[b[0], b[1]], [b[2], b[3]]], { padding: 50, duration: 0, maxZoom: 15 });
    fitted.current = true;
  }, [datasets, ready]);

  // Zoom ke satu layer (tombol di sidebar)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !focus) return;
    const d = datasetsRef.current.find((x) => x.id === focus.id);
    if (!d?.bbox) return;
    map.fitBounds([[d.bbox[0], d.bbox[1]], [d.bbox[2], d.bbox[3]]], {
      padding: 60,
      duration: 700,
      maxZoom: 16,
    });
  }, [focus, ready]);

  // Muat layer saat pertama kali dicentang, lalu cukup tampil/sembunyikan
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;

    datasets.forEach(async (d) => {
      const show = visible[d.id] !== false;
      if (loaded.current.includes(d.id)) return setVisibility(map, d.id, show);
      if (!show || loading.current.has(d.id)) return;

      loading.current.add(d.id);
      try {
        let lastError: unknown;
        let data: unknown;
        for (let attempt = 0; attempt < 2; attempt += 1) {
          try {
            const res = await fetch(`/api/datasets/${d.id}/geojson`, { cache: "no-store" });
            if (!res.ok) throw new Error(`Gagal memuat layer "${d.name}" (${res.status}).`);
            data = await res.json();
            lastError = undefined;
            break;
          } catch (error) {
            lastError = error;
            if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 350));
          }
        }
        if (lastError) throw lastError;
        if (mapRef.current !== map) return; // peta sudah dibuang
        addLayers(map, d, data);
        const ids = layerIds(d.id);
        for (const k of ["polyFill", "lineHit", "pin"] as const) owners.current.set(ids[k], d);
        loaded.current.push(d.id);
        // pertahankan urutan sesuai daftar dataset
        loaded.current.sort(
          (a, b) =>
            datasetsRef.current.findIndex((x) => x.id === a) -
            datasetsRef.current.findIndex((x) => x.id === b)
        );
        restack(map, loaded.current);
        setVisibility(map, d.id, visibleRef.current[d.id] !== false);
        setError(null);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Gagal memuat layer.");
      } finally {
        loading.current.delete(d.id);
      }
    });
  }, [datasets, visible, ready]);

  return (
    <div className="map-wrap">
      <div ref={el} className="map" />
      {error && <div className="map-error">{error}</div>}
    </div>
  );
}
