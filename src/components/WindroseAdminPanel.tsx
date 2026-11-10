"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";

const months = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
type WindroseRow = { month: number; dominantDirection: string; dominantFrequency: string; calm: string; season: string; waveHeight: string; period: string };
type WindroseForm = Omit<WindroseRow, "month">;
const emptyForm: WindroseForm = { dominantDirection: "", dominantFrequency: "", calm: "", season: "", waveHeight: "", period: "" };

export default function WindroseAdminPanel() {
  const router = useRouter();
  const [month, setMonth] = useState("1");
  const [file, setFile] = useState<File | null>(null);
  const [form, setForm] = useState<WindroseForm>(emptyForm);
  const [rows, setRows] = useState<WindroseRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [host, setHost] = useState<HTMLElement | null>(null);

  useEffect(() => { setHost(document.querySelector<HTMLElement>(".admin-main")); }, []);
  useEffect(() => { fetch("/api/admin/windrose").then((response) => response.ok ? response.json() : []).then((data: WindroseRow[]) => { setRows(data); const current = data.find((row) => row.month === 1); if (current) setForm(current); }).catch(() => undefined); }, []);
  useEffect(() => {
    const input = document.querySelector<HTMLInputElement>(".windrose-admin-panel input[type=file]");
    const label = input?.closest("label");
    if (!input || !label || !rows.some((row) => row.month === Number(month))) return;
    const link = document.createElement("a");
    link.className = "windrose-current-file";
    link.href = `/api/windrose?month=${month}&format=svg`;
    link.target = "_blank";
    link.rel = "noreferrer";
    link.textContent = "Lihat SVG yang tersimpan";
    label.appendChild(link);
    return () => link.remove();
  }, [month, rows]);
  const loadMonth = (value: string) => { setMonth(value); setFile(null); setMessage(""); setError(""); const existing = rows.find((row) => row.month === Number(value)); setForm(existing ?? emptyForm); };
  const editRow = (row: WindroseRow) => { setMonth(String(row.month)); setForm(row); setFile(null); setMessage(`Mengedit data ${months[row.month - 1]}. Pilih SVG baru pada kolom file jika grafiknya ingin diganti.`); setError(""); window.setTimeout(() => document.querySelector<HTMLElement>(".windrose-admin-panel")?.scrollIntoView({ behavior: "smooth", block: "start" }), 0); };
  const update = (key: keyof WindroseForm, value: string) => setForm((current) => ({ ...current, [key]: value }));
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage(""); setError("");
    const data = new FormData(); data.set("month", month); if (file) data.set("svg", file); Object.entries(form).forEach(([key, value]) => data.set(key, value));
    try { const response = await fetch("/api/admin/windrose", { method: "POST", body: data }); const result = await response.json().catch(() => ({})); if (!response.ok) throw new Error(result.error ?? "Data windrose gagal disimpan."); const saved = { month: Number(month), ...form }; setRows((current) => [...current.filter((row) => row.month !== Number(month)), saved].sort((a, b) => a.month - b.month)); setMessage(`Windrose ${months[Number(month) - 1]} berhasil disimpan.`); setFile(null); router.refresh(); } catch (reason) { setError(reason instanceof Error ? reason.message : "Data windrose gagal disimpan."); } finally { setBusy(false); }
  }
  if (!host) return null;
  return createPortal(<>
    <section className="windrose-admin-panel"><div className="panel-title"><span className="upload-title-icon">≋</span><div><h2>Upload Data Angin / Windrose</h2><p>Unggah SVG windrose dan metadata angin untuk ditampilkan di dashboard peta.</p></div></div><form onSubmit={submit}><div className="windrose-admin-grid"><label>Bulan<select value={month} onChange={(event) => loadMonth(event.target.value)}>{months.map((name, index) => <option value={index + 1} key={name}>{name}</option>)}</select></label><label>Grafik Windrose (.SVG)<input type="file" accept=".svg,image/svg+xml" onChange={(event) => setFile(event.target.files?.[0] ?? null)} required={!rows.some((row) => row.month === Number(month))}/></label><label>Arah dominan (asal)<input value={form.dominantDirection} onChange={(event) => update("dominantDirection", event.target.value)} placeholder="Barat" required /></label><label>Frekuensi dominan<input value={form.dominantFrequency} onChange={(event) => update("dominantFrequency", event.target.value)} placeholder="29,5%" required /></label><label>Calm (&lt;0,5 m/s)<input value={form.calm} onChange={(event) => update("calm", event.target.value)} placeholder="12,12%" required /></label><label>Musim<input value={form.season} onChange={(event) => update("season", event.target.value)} placeholder="Barat" required /></label><label>Tinggi Gelombang<input value={form.waveHeight} onChange={(event) => update("waveHeight", event.target.value)} placeholder="1,3 meter" required /></label><label>Periode<input value={form.period} onChange={(event) => update("period", event.target.value)} placeholder="12,3 detik" required /></label></div><div className="windrose-admin-actions"><small>{rows.some((row) => row.month === Number(month)) ? "Data bulan ini sudah tersedia. Upload SVG baru hanya jika grafik ingin diganti." : "SVG wajib diunggah untuk bulan ini."}</small><button className="save-btn" disabled={busy}>{busy ? "Menyimpan..." : "Simpan Windrose"}</button></div>{message && <p className="account-success">{message}</p>}{error && <p className="inline-error">{error}</p>}</form></section>
    <section className="windrose-history"><div className="layers-head"><h2>History Data Angin <span>{rows.length} Bulan<br />Tersimpan</span></h2><small>Gunakan tombol Edit untuk memuat data kembali ke form.</small></div><div className="windrose-history-wrap"><table><thead><tr><th>BULAN</th><th>ARAH DOMINAN</th><th>FREKUENSI</th><th>CALM</th><th>MUSIM</th><th>TINGGI GELOMBANG</th><th>PERIODE</th><th>AKSI</th></tr></thead><tbody>{rows.map((row) => <tr key={row.month}><td><strong>{months[row.month - 1]}</strong></td><td>{row.dominantDirection}</td><td>{row.dominantFrequency}</td><td>{row.calm}</td><td>{row.season}</td><td>{row.waveHeight}</td><td>{row.period}</td><td><button type="button" className="text-action" onClick={() => editRow(row)}>✎ Edit</button></td></tr>)}</tbody></table>{rows.length === 0 && <p className="empty-state">Belum ada history data angin.</p>}</div></section>
  </>, host);
}
