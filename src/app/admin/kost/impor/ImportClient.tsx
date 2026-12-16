"use client";

import Link from "next/link";
import { useState } from "react";

type Row = {
  line: number;
  nama: string;
  data: null | { tipe: string; hargaMin: number; periodeSewa: string; latitude: number; longitude: number; alamat: string; kontak: string | null };
  errors: string[];
  warnings: string[];
  duplicate: string | null;
};
type Summary = { total: number; ready: number; duplicates: number; invalid: number; saved?: number; status?: string };
type Preview = { summary: Summary; unknownColumns: string[]; rows: Row[] };
type Created = { id: string; nama: string; slug: string };

const TIPE: Record<string, string> = { PUTRA: "Putra", PUTRI: "Putri", CAMPUR: "Campur" };

// Excel di Windows kadang menyimpan CSV dengan encoding ANSI, bukan UTF-8.
async function readText(file: File) {
  const buffer = await file.arrayBuffer();
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buffer);
  } catch {
    return new TextDecoder("windows-1252").decode(buffer);
  }
}

export default function ImportClient() {
  const [fileName, setFileName] = useState("");
  const [csv, setCsv] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [created, setCreated] = useState<{ summary: Summary; created: Created[] } | null>(null);
  const [status, setStatus] = useState<"DRAFT" | "TERBIT">("DRAFT");
  const [busy, setBusy] = useState<"" | "preview" | "save">("");
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<"semua" | "siap" | "masalah">("semua");

  async function send(commit: boolean, text = csv) {
    setBusy(commit ? "save" : "preview");
    setError("");
    try {
      const response = await fetch("/api/admin/kost/import", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ csv: text, commit, status }) });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(json.error || "Gagal memproses file.");
      if (commit) { setCreated(json); setPreview(null); }
      else setPreview(json);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal memproses file.");
    } finally {
      setBusy("");
    }
  }

  async function pickFile(file: File | undefined) {
    setPreview(null);
    setCreated(null);
    setError("");
    if (!file) return;
    if (/\.xlsx?$/i.test(file.name)) {
      setFileName("");
      setError("File Excel (.xlsx) belum bisa dibaca langsung. Di Excel pilih File → Save As → \"CSV UTF-8 (Comma delimited)\", lalu unggah file .csv-nya.");
      return;
    }
    if (file.size > 1_000_000) { setError("File terlalu besar (maks. 1 MB)."); return; }
    const text = await readText(file);
    setFileName(file.name);
    setCsv(text);
    await send(false, text);
  }

  const rows = preview?.rows.filter((row) => filter === "semua" || (filter === "siap" ? row.data && !row.duplicate : !row.data || row.duplicate)) ?? [];

  if (created) {
    return (
      <section className="imp-card imp-done">
        <h2>{created.summary.saved} kost berhasil disimpan</h2>
        <p>
          Status: <b>{created.summary.status === "TERBIT" ? "Terbit, sudah tampil di peta dan daftar kost publik" : "Draft, belum tampil di publik"}</b>.
          {created.summary.status !== "TERBIT" && " Buka tiap kost, lengkapi data dan foto, lalu terbitkan."}
        </p>
        <ul className="imp-created">
          {created.created.map((kost) => <li key={kost.id}><span>{kost.nama}</span><Link href={`/admin/kost/${kost.id}/edit`}>Lengkapi &amp; tambah foto →</Link></li>)}
        </ul>
        <div className="imp-actions">
          <Link href="/admin/kost" className="imp-btn">Lihat di Manajemen Kost</Link>
          {created.summary.status === "TERBIT" && <Link href="/peta" className="imp-btn imp-btn-ghost">Lihat di peta</Link>}
          <button type="button" className="imp-btn imp-btn-ghost" onClick={() => { setCreated(null); setCsv(""); setFileName(""); }}>Impor file lain</button>
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="imp-grid">
        <div className="imp-card">
          <h2>1. Unggah file CSV</h2>
          <label className={`imp-drop${busy === "preview" ? " is-busy" : ""}`}>
            <input type="file" accept=".csv,text/csv,.xlsx,.xls" onChange={(event) => { pickFile(event.target.files?.[0]); event.target.value = ""; }} />
            <b>{busy === "preview" ? "Memeriksa data…" : fileName || "Pilih file .csv"}</b>
            <small>Maks. 500 baris · 1 MB. Link pendek Google Maps dibaca otomatis, jadi pemeriksaan bisa butuh beberapa detik.</small>
          </label>
          {error && <p className="imp-error" role="alert">{error}</p>}
        </div>
        <div className="imp-card imp-help">
          <h2>Cara mengisi</h2>
          <ul>
            <li><b>Wajib:</b> <code>nama</code> dan titik lokasi, yaitu <code>link_maps</code> <em>atau</em> <code>latitude</code> + <code>longitude</code>.</li>
            <li><b>link_maps:</b> di Google Maps buka tempat kost → <em>Bagikan</em> → <em>Salin link</em>. Bisa juga tekan lama titik di peta lalu salin angka koordinatnya.</li>
            <li><b>tipe:</b> putra / putri / campur. Kalau kosong, ditebak dari nama (mis. &quot;Kost Minang Putri&quot;), selain itu dianggap campur.</li>
            <li><b>harga_min:</b> boleh <code>800000</code>, <code>Rp 800.000</code>, atau <code>800rb</code>. Kalau kosong, tampil &quot;Harga belum didata&quot;.</li>
            <li><b>kontak:</b> nomor WhatsApp pemilik. Hanya tampil di publik kalau <code>tampilkan_kontak</code> diisi <code>ya</code> <em>dan</em> pemilik sudah setuju.</li>
            <li><b>fasilitas:</b> pisahkan dengan koma, mis. <code>Kamar Mandi Dalam, WiFi, Parkir</code>.</li>
            <li>Kolom lain boleh kosong. Kost yang namanya sudah ada atau titiknya kurang dari 10 m dari kost lain akan dilewati.</li>
            <li>Foto diunggah per kost setelah impor, lewat tombol <em>Lengkapi &amp; tambah foto</em>.</li>
          </ul>
        </div>
      </section>

      {preview && (
        <section className="imp-card">
          <div className="imp-head">
            <h2>2. Periksa hasil</h2>
            <div className="imp-stats">
              <span><b>{preview.summary.total}</b> baris</span>
              <span className="ok"><b>{preview.summary.ready}</b> siap disimpan</span>
              <span className="warn"><b>{preview.summary.duplicates}</b> sudah ada</span>
              <span className="bad"><b>{preview.summary.invalid}</b> perlu diperbaiki</span>
            </div>
          </div>
          {preview.unknownColumns.length > 0 && <p className="imp-note">Kolom ini tidak dikenali dan diabaikan: {preview.unknownColumns.join(", ")}.</p>}
          <div className="imp-tabs" role="tablist">
            {(["semua", "siap", "masalah"] as const).map((key) => <button key={key} type="button" role="tab" aria-selected={filter === key} onClick={() => setFilter(key)}>{key === "semua" ? "Semua" : key === "siap" ? "Siap disimpan" : "Bermasalah / dilewati"}</button>)}
          </div>
          <div className="imp-table-wrap">
            <table className="imp-table">
              <thead><tr><th>Baris</th><th>Nama kost</th><th>Status</th><th>Tipe</th><th>Harga</th><th>Titik lokasi</th><th>Catatan</th></tr></thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.line} className={!row.data ? "is-bad" : row.duplicate ? "is-skip" : ""}>
                    <td>{row.line}</td>
                    <td><b>{row.nama || "—"}</b>{row.data && <small>{row.data.alamat}</small>}</td>
                    <td><span className={`imp-pill ${!row.data ? "bad" : row.duplicate ? "warn" : "ok"}`}>{!row.data ? "Perlu diperbaiki" : row.duplicate ? "Dilewati" : "Siap"}</span></td>
                    <td>{row.data ? TIPE[row.data.tipe] : "—"}</td>
                    <td>{row.data ? (row.data.hargaMin > 0 ? `Rp ${row.data.hargaMin.toLocaleString("id-ID")}` : "Belum didata") : "—"}</td>
                    <td>{row.data ? <a href={`https://www.openstreetmap.org/?mlat=${row.data.latitude}&mlon=${row.data.longitude}#map=19/${row.data.latitude}/${row.data.longitude}`} target="_blank" rel="noreferrer">{row.data.latitude.toFixed(5)}, {row.data.longitude.toFixed(5)}</a> : "—"}</td>
                    <td className="imp-msgs">
                      {row.duplicate && <span className="warn">{row.duplicate}</span>}
                      {row.errors.map((message) => <span key={message} className="bad">{message}</span>)}
                      {row.warnings.map((message) => <span key={message}>{message}</span>)}
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && <tr><td colSpan={7} className="imp-empty">Tidak ada baris di kategori ini.</td></tr>}
              </tbody>
            </table>
          </div>

          <div className="imp-save">
            <fieldset>
              <legend>3. Simpan sebagai</legend>
              <label><input type="radio" name="imp-status" checked={status === "DRAFT"} onChange={() => setStatus("DRAFT")} /> <span><b>Draft (disarankan)</b><small>Belum tampil di publik. Cek dan lengkapi dulu, lalu terbitkan satu per satu.</small></span></label>
              <label><input type="radio" name="imp-status" checked={status === "TERBIT"} onChange={() => setStatus("TERBIT")} /> <span><b>Langsung terbit</b><small>Langsung tampil di peta dan daftar kost publik.</small></span></label>
            </fieldset>
            <div className="imp-actions">
              <button type="button" className="imp-btn" disabled={!preview.summary.ready || busy !== ""} onClick={() => send(true)}>
                {busy === "save" ? "Menyimpan…" : `Simpan ${preview.summary.ready} kost`}
              </button>
              <button type="button" className="imp-btn imp-btn-ghost" disabled={busy !== ""} onClick={() => send(false)}>Periksa ulang</button>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
