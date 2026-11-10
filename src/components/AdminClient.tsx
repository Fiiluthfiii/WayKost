"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { KIND_LABEL, type GeomKind } from "@/lib/types";
import { DEFAULT_CATEGORIES } from "@/lib/category";
import AdminShell from "@/components/AdminShell";

type Row = { id: string; name: string; category: string; description: string | null; featureCount: number; isActive: boolean; createdAt: string; kinds: GeomKind[]; depthMin: number | null; depthMax: number | null; photos: { id: string; originalName: string; size: number; contentType: string; createdAt: string }[] };

function Icon({ name, size = 22 }: { name: string; size?: number }) {
  const p = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (name === "layers") return <svg {...p}><path d="m12 2 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 17l9 5 9-5"/></svg>;
  if (name === "upload") return <svg {...p}><path d="M12 16V4m0 0L7 9m5-5 5 5"/><path d="M5 15v4h14v-4"/></svg>;
  if (name === "download") return <svg {...p}><path d="M12 3v12m0 0 5-5m-5 5-5-5M5 21h14"/></svg>;
  if (name === "search") return <svg {...p}><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></svg>;
  if (name === "eye") return <svg {...p}><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/></svg>;
  if (name === "eyeOff") return <svg {...p}><path d="m3 3 18 18M10.6 6.2A11.7 11.7 0 0 1 12 6c6.5 0 10 6 10 6a18 18 0 0 1-3.2 3.8M6.2 6.8C3.5 8.7 2 12 2 12s3.5 6 10 6c1.6 0 3-.4 4.2-.9"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>;
  if (name === "trash") return <svg {...p}><path d="M4 7h16M10 11v6m4-6v6M9 7V4h6v3m-9 0 1 13h10l1-13"/></svg>;
  if (name === "file") return <svg {...p}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/></svg>;
  if (name === "point") return <svg {...p}><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>;
  if (name === "line") return <svg {...p}><circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="m7.5 16.5 9-9"/></svg>;
  if (name === "polygon") return <svg {...p}><path d="m5 5 12-1 3 8-7 8-9-4Z"/><path d="m5 5 8 5 7 2M13 10l-1 10"/></svg>;
  if (name === "info") return <svg {...p}><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></svg>;
  if (name === "logout") return <svg {...p}><path d="M10 17l5-5-5-5m5 5H3M14 3h5v18h-5"/></svg>;
  return <svg {...p}><circle cx="12" cy="12" r="9"/></svg>;
}

function CategoryPicker({ category, setCategory }: { category: string; setCategory: (value: string) => void }) {
  const isDefault = DEFAULT_CATEGORIES.includes(category as typeof DEFAULT_CATEGORIES[number]);
  return <div className="category-quick-choice category-in-form"><label htmlFor="default-category">Ikon Kategori <i>*</i></label><select id="default-category" value={isDefault ? category : "CUSTOM"} onChange={(e) => { const next = e.target.value === "CUSTOM" ? "" : e.target.value; setCategory(next); const input = document.querySelector<HTMLInputElement>('input[name="category"]'); if (input) input.value = next; }}><option value="CUSTOM">Custom / ketik kategori</option>{DEFAULT_CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}</select><span>{isDefault ? `Ikon otomatis: ${category}` : "Custom menggunakan pin standar"}</span></div>;
}

function EditLayerModal({ row, close, saved }: { row: Row; close: () => void; saved: (message: string) => void }) {
  const [name, setName] = useState(row.name); const [description, setDescription] = useState(row.description ?? ""); const [files, setFiles] = useState<FileList | null>(null); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  async function submit(e: React.FormEvent) { e.preventDefault(); setBusy(true); setError(""); try { const update = await fetch(`/api/admin/datasets/${row.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, description }) }); const updateJson = await update.json().catch(() => ({})); if (!update.ok) throw new Error(updateJson.error || "Data layer gagal diperbarui."); if (files?.length) { const form = new FormData(); Array.from(files).forEach((file) => form.append("photos", file)); const upload = await fetch(`/api/admin/datasets/${row.id}/photos`, { method: "POST", body: form }); const uploadJson = await upload.json().catch(() => ({})); if (!upload.ok) throw new Error(uploadJson.error || "Foto gagal diunggah."); } saved("Layer dan galeri foto berhasil diperbarui."); close(); } catch (err) { setError(err instanceof Error ? err.message : "Gagal menyimpan perubahan."); } finally { setBusy(false); } }
  async function removePhoto(photoId: string) { if (!confirm("Hapus foto ini dari galeri?")) return; setBusy(true); try { const res = await fetch(`/api/admin/datasets/${row.id}/photos`, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ photoId }) }); const json = await res.json().catch(() => ({})); if (!res.ok) throw new Error(json.error || "Foto gagal dihapus."); saved("Foto berhasil dihapus."); close(); } catch (err) { setError(err instanceof Error ? err.message : "Foto gagal dihapus."); } finally { setBusy(false); } }
  return <div className="edit-layer-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}><form className="edit-layer-modal" onSubmit={submit}><button type="button" className="edit-layer-close" onClick={close}>×</button><span className="eyebrow">EDIT LAYER & GALERI</span><h2>{row.name}</h2><label>Nama Layer<input value={name} onChange={(e) => setName(e.target.value)} required /></label><label>Deskripsi<textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={250} rows={3} /></label><label>Tambah Foto Galeri <small>JPG, PNG, WebP · maksimal 12 foto · 10 MB per foto</small><input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(e) => setFiles(e.target.files)} /></label><div className="edit-layer-photo-list">{row.photos.length ? row.photos.map((photo) => <div key={photo.id}><span>{photo.originalName}</span><button type="button" onClick={() => removePhoto(photo.id)}>Hapus</button></div>) : <small>Belum ada foto tersimpan.</small>}</div>{error && <p className="inline-error">{error}</p>}<div className="edit-layer-actions"><button type="button" className="text-action" onClick={close}>Batal</button><button className="save-btn" disabled={busy}>{busy ? "Menyimpan..." : "Simpan Perubahan"}</button></div></form></div>;
}

export default function AdminClient({ datasets, superAdmin = false, user }: { datasets: Row[]; superAdmin?: boolean; user: { name: string; email: string; role: "ADMIN" | "SUPER_ADMIN" } }) {
  const router = useRouter(); const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false); const [query, setQuery] = useState(""); const [color, setColor] = useState("#0ea5e9"); const [category, setCategory] = useState("BATIMETRI & KEDALAMAN LAUT"); const [iconHost, setIconHost] = useState<HTMLElement | null>(null); const [editing, setEditing] = useState<Row | null>(null);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null); const [kindFilter, setKindFilter] = useState<"all" | GeomKind>("all");
  const templateColors = ["#16a9e2", "#f43f5e", "#11b3ca", "#12b981", "#f59e0b"];
  const filtered = useMemo(() => datasets.filter((d) => `${d.name} ${d.category}`.toLowerCase().includes(query.toLowerCase()) && (kindFilter === "all" || d.kinds.includes(kindFilter))), [datasets, query, kindFilter]);
  useEffect(() => { const grid = document.querySelector<HTMLElement>(".field-grid"); if (!grid) return; const host = document.createElement("div"); host.className = "icon-field-host"; grid.append(host); setIconHost(host); return () => host.remove(); }, []);
  const activeCount = datasets.filter((d) => d.isActive).length; const featureCount = datasets.reduce((sum, d) => sum + d.featureCount, 0);
  useEffect(() => {
    const scale = document.querySelector<HTMLElement>(".depth-scale");
    if (!scale) return;
    const values = datasets.flatMap((d) => [d.depthMin, d.depthMax]).filter((value): value is number => value != null && Number.isFinite(value));
    if (!values.length) { scale.hidden = true; return; }
    scale.hidden = false;
    const min = Math.min(...values); const max = Math.max(...values); const step = (max - min) / 4;
    const labels = scale.querySelectorAll<HTMLElement>(".scale-labels > *");
    labels.forEach((label, index) => { label.textContent = `${(min + step * index).toFixed(1)} m${index === 0 ? " (Dangkal)" : index === 2 ? " (Sedang)" : index === 4 ? " (Paling Dalam)" : ""}`; });
  }, [datasets]);
  useEffect(() => {
    const input = fileRef.current;
    const title = input?.closest(".dropzone")?.querySelector("strong");
    if (!input || !title) return;
    const initialTitle = title.textContent ?? "Tarik & lepas berkas GeoJSON ke sini, atau telusuri file";
    const updateTitle = () => {
      const file = input.files?.[0];
      const nameInput = input.closest("form")?.querySelector<HTMLInputElement>('input[name="name"]');
      if (file && nameInput && !nameInput.value.trim()) {
        nameInput.value = file.name.replace(/\.(geojson|json)$/i, "");
      }
      title.textContent = file ? `File dipilih: ${file.name}` : initialTitle;
    };
    input.addEventListener("change", updateTitle);
    return () => input.removeEventListener("change", updateTitle);
  }, []);
  useEffect(() => {
    const dashboardLink = document.querySelector<HTMLAnchorElement>('a.side-link[href="/dashboard"]');
    dashboardLink?.setAttribute("target", "_blank");
    dashboardLink?.setAttribute("rel", "noopener noreferrer");
  }, []);
  useEffect(() => {
    const actionRows = Array.from(document.querySelectorAll<HTMLElement>(".row-actions"));
    actionRows.forEach((actions, index) => {
      if (actions.querySelector(".edit-action")) return;
      const button = document.createElement("button");
      button.type = "button"; button.className = "edit-action"; button.textContent = "✎  Edit";
      button.addEventListener("click", () => setEditing(filtered[index] ?? null)); actions.prepend(button);
    });
    return () => document.querySelectorAll(".edit-action").forEach((button) => button.remove());
  }, [filtered]);
  async function upload(e: React.FormEvent<HTMLFormElement>) { e.preventDefault(); const formEl = e.currentTarget; setBusy(true); setMsg(null); try { const res = await fetch("/api/admin/datasets", { method: "POST", body: new FormData(formEl) }); const json = await res.json().catch(() => ({})); if (!res.ok) throw new Error(json.error ?? "Upload gagal."); setMsg({ type: "ok", text: `Berhasil: ${json.featureCount} fitur tersimpan (CRS asal ${json.sourceCrs}).` }); formEl.reset(); setCategory("BATIMETRI & KEDALAMAN LAUT"); setColor("#0ea5e9"); router.refresh(); } catch (err) { setMsg({ type: "err", text: err instanceof Error ? err.message : "Upload gagal." }); } finally { setBusy(false); } }
  async function toggle(d: Row) { await fetch(`/api/admin/datasets/${d.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isActive: !d.isActive }) }); router.refresh(); }
  async function remove(d: Row) { if (!confirm(`Hapus layer "${d.name}"? Tindakan ini tidak bisa dibatalkan.`)) return; await fetch(`/api/admin/datasets/${d.id}`, { method: "DELETE" }); router.refresh(); }
  async function logout() { await fetch("/api/auth/logout", { method: "POST" }); router.push("/admin/login"); router.refresh(); }
  function notify(text: string) { setMsg({ type: "ok", text }); router.refresh(); }
  return <AdminShell active="layers" superAdmin={superAdmin} user={user}><div className="admin-content">{iconHost && createPortal(<CategoryPicker category={category} setCategory={setCategory}/>, iconHost)}{editing && <EditLayerModal row={editing} close={() => setEditing(null)} saved={notify} />}
    
    <main className="admin-main"><div className="admin-topbar"><span className="topbar-mark">◈</span><strong>Pusat Kendali Geospasial Wilayah Pesisir & Kemaritiman</strong></div><div className="admin-intro"><div className="eyebrow"><span>▱</span> SPATIAL REPOSITORY <b>/ DESA BATU MENYAN</b></div><h1>Kelola Data Peta</h1><p>Repositori layer geospasial terpadu. Unggah format GeoJSON, automasi reproyeksi WGS84, konfigurasi simbol peta tematik, serta kontrol visibilitas publik.</p><button type="button" className="refresh-data" onClick={() => router.refresh()}>↻ <span>Refresh<br />Data</span></button></div>
      <div className="admin-stats"><div className="stat-card"><div><span className="stat-kicker">TOTAL LAYER AKTIF</span><strong>{activeCount}</strong> <b>Layer</b></div><span className="stat-icon cyan"><Icon name="layers" /></span></div><div className="stat-card"><div><span className="stat-kicker">TOTAL VEKTOR FITUR</span><strong>{featureCount}</strong> <b>Fitur</b></div><span className="stat-icon blue"><Icon name="file" /></span></div><div className="stat-card"><div><span className="stat-kicker">RENTANG KEDALAMAN</span><strong>{Math.max(...datasets.map((d) => d.depthMax ?? 0), 0).toFixed(1)}</strong> <b>m (LAT)</b></div><span className="stat-icon teal"><Icon name="layers" /></span></div><div className="stat-card"><div><span className="stat-kicker">STATUS VISIBILITAS</span><strong>{datasets.length ? Math.round((activeCount / datasets.length) * 100) : 0}%</strong> <em>Publik</em></div><span className="stat-icon green"><Icon name="eye" /></span></div></div>
      {msg && <div className={`admin-alert ${msg.type}`}><span className="alert-icon"><Icon name="info" size={20} /></span><div><strong>{msg.type === "ok" ? "Berhasil memproses layer spasial" : "Gagal memproses layer"}</strong><span>{msg.text}</span></div><button onClick={() => setMsg(null)} aria-label="Tutup">×</button></div>}
      <form className="upload-panel" onSubmit={upload}><div className="panel-title"><span className="upload-title-icon"><Icon name="upload" /></span><div><h2>Upload Layer Spasial Baru</h2><p>Mendukung berkas GeoJSON, TopoJSON, dan koordinat atribut Shapefile ekspor.</p></div></div><div className="field-grid"><label>Nama Layer <i>*</i><small>Wajib diisi</small><input name="name" required placeholder="Contoh: Dermaga Wisata Desa Batu Menyan" /></label><label>Kategori Data <i>*</i><small>Klasifikasi layer</small><input name="category" defaultValue="BATIMETRI & KEDALAMAN LAUT" /></label></div><label className="wide-field">Deskripsi Meta <span>(Opsional)</span><small>Maks. 250 karakter</small><textarea name="description" rows={2} placeholder="Keterangan tambahan metadata spasial, sensor perolehan data, atau catatan pemetaan..." /></label><div className="upload-bottom"><div className="file-column"><label>Berkas Spasial (.geojson / .json)</label><div className="dropzone" onClick={() => fileRef.current?.click()}><input ref={fileRef} name="file" type="file" accept=".geojson,.json,application/geo+json,application/json" required onClick={(e) => e.stopPropagation()} /><span className="drop-icon"><Icon name="upload" /></span><strong>Tarik & lepas berkas GeoJSON ke sini, atau <b>telusuri file</b></strong><p>Kompatibel dengan FeatureCollection bertipe Point, LineString, Polygon, serta Multi-Polygon geometris.</p><div className="geometry-pills"><span>● &nbsp; Titik (Pin)</span><span>━ &nbsp; Garis (Line)</span><span>● &nbsp; Polygon Luas</span></div></div></div><div className="color-panel"><div><h3>Warna Simbol Vektor</h3><span>Digunakan untuk titik pin dan garis kontur.</span></div><code>{color}</code><div className="color-swatches">{templateColors.map((template) => <button type="button" key={template} className={`color-swatch ${color === template ? "selected" : ""}`} style={{ background: template }} aria-label={`Pilih warna ${template}`} onClick={() => setColor(template)} />)}</div><label className="custom-color"><input name="color" type="color" value={color} onChange={(e) => setColor(e.target.value)} /> CUSTOM COLOR <b>{color}</b></label></div></div><div className="validation-row"><span><Icon name="info" size={20} /></span><div><strong>Validasi Geometri & Proyeksi Otomatis</strong><p>Mendukung titik (pin), garis, dan poligon beserta versi multi. Sistem secara otomatis mendeteksi proyeksi UTM (mis. EPSG:32748) dan mentransformasikan ke datum WGS84 sebelum publikasi.</p></div><button className="save-btn" disabled={busy}><Icon name="upload" size={20} /> {busy ? "Memproses..." : "Unggah & Simpan Layer"}</button></div>{msg?.type === "err" && <p className="inline-error" role="alert">{msg.text}</p>}</form>
      <section className="layers-panel"><div className="layers-head"><h2>Daftar Layer Spasial <span>{datasets.length} Layer<br />Terdaftar</span></h2><div className="table-tools"><label className="search"><Icon name="search" size={18} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari nama layer..." /></label><div className="filter-tabs">{(["all", "point", "line", "polygon"] as const).map((k) => <button type="button" key={k} className={kindFilter === k ? "selected" : ""} onClick={() => setKindFilter(k)}>{k === "all" ? "Semua" : KIND_LABEL[k]}</button>)}</div></div></div><div className="layer-table-wrap"><table className="layer-table"><thead><tr><th>NAMA & METADATA</th><th>KATEGORI</th><th>GEOMETRI</th><th>JUMLAH FITUR</th><th>STATUS PUBLIK</th><th>AKSI MANAJEMEN</th></tr></thead><tbody>{filtered.map((d) => <tr key={d.id}><td><div className={`dataset-icon icon-${d.kinds[0] ?? "polygon"}`}><Icon name={d.kinds[0] ?? "polygon"} size={21} /></div><div className="dataset-name"><strong>{d.name}</strong><span>{d.description || "Tidak ada deskripsi layer."}</span></div></td><td><span className="category-tag">{d.category}</span></td><td><div className="kind-tags">{d.kinds.map((k) => <span key={k} className={`kind-tag ${k}`}>{KIND_LABEL[k]}</span>)}</div></td><td><b>{d.featureCount} Fitur</b></td><td><span className={`public-status ${d.isActive ? "active" : "hidden"}`}>{d.isActive ? "Tampil ke warga" : "Disembunyikan"}</span></td><td><div className="row-actions"><a className="download-action" href={`/api/admin/datasets/${d.id}/download`} download={`${d.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.geojson`}><Icon name="download" size={15} /> Download</a><button type="button" className="text-action" onClick={() => toggle(d)}><Icon name={d.isActive ? "eyeOff" : "eye"} size={15} /> {d.isActive ? "Sembunyikan" : "Tampilkan"}</button><button type="button" className="delete-action" onClick={() => remove(d)}><Icon name="trash" size={14} /> Hapus</button></div></td></tr>)}</tbody></table>{filtered.length === 0 && <p className="empty-state">Belum ada layer yang cocok dengan pencarian.</p>}</div><div className="depth-scale"><div><h3>≋ Skala Gradasi Kedalaman Batimetri Aktif</h3><span>Datum Pasut Terendah (LAT)</span></div><div className="gradient-bar" /><div className="scale-labels"><span>0.3 m (Dangkal)</span><span>6.6 m</span><span>16.0 m (Sedang)</span><span>22.4 m</span><b>28.5 m (Paling Dalam)</b></div></div><div className="table-footer"><span>Menampilkan {filtered.length} dari {datasets.length} total layer terdaftar Desa Batu Menyan</span></div></section>
    </main></div>
  </AdminShell>;
}
