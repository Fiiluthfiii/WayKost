"use client";

import { useState } from "react";

export default function ContactSection() {
  const [notice, setNotice] = useState("");
  const [noticeError, setNoticeError] = useState(false);
  const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true); setNotice(""); setNoticeError(false);
    try {
      const response = await fetch("/api/contact", { method: "POST", body: new FormData(form) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) { setNoticeError(true); setNotice(result.error ?? "Pesan gagal dikirim."); return; }
      form.reset();
      setNoticeError(false); setNotice("Pesan berhasil dikirim. Terima kasih, pengelola akan segera menindaklanjuti.");
    } catch {
      setNoticeError(true); setNotice("Pesan belum dapat dikirim. Periksa koneksi lalu coba lagi.");
    } finally {
      setBusy(false);
    }
  }
  return <section className="contact-page" id="kontak">{notice && <div className={`contact-toast ${noticeError ? "error" : "success"}`} role="status"><span>{noticeError ? "!" : "✓"}</span><p>{notice}</p><button type="button" onClick={() => setNotice("")} aria-label="Tutup notifikasi">×</button></div>}
    <div className="contact-hero"><div className="contact-container"><span className="contact-kicker">LAYANAN GEOSPASIAL & PESISIR TERPADU</span><h1>Hubungi Pengelola WebGIS PETANG & Pemerintah Desa Batu Menyan</h1><p>Pusat informasi spasial, layanan pengaduan keselamatan perairan, perizinan nelayan, dan<br className="contact-desktop"/> kerja sama pariwisata pesisir Teluk Pandan.</p></div></div>
    <div className="contact-container contact-layout"><form className="contact-form" onSubmit={submit}><div className="contact-form-head"><div><span>FORMULIR INTERAKTIF</span><h2>Kirim Pesan & Pengaduan Spasial</h2></div><b>Respon Cepat Tim SIG</b></div><div className="contact-form-body"><div className="contact-fields-two"><Field label="Nama Lengkap" name="name" placeholder="Contoh: Rian Pratama"/><Field label="Nomor WhatsApp" name="phone" placeholder="0812-xxxx-xxxx"/><Field label="Email" name="email" type="email" placeholder="nama@email.com"/></div><label className="contact-field"><span>Kategori Pengaduan / Usulan</span><div className="contact-input"><select name="category" defaultValue="Laporan Bahaya Navigasi / Karang Dangkal Baru"><option>Laporan Bahaya Navigasi / Karang Dangkal Baru</option><option>Permohonan Data GeoJSON</option><option>Kerja Sama Pariwisata Pesisir</option><option>Pertanyaan Umum</option></select></div></label><label className="contact-field"><span>Judul Pesan</span><input name="subject" required placeholder="Ringkasan singkat permohonan atau laporan"/></label><label className="contact-field contact-message"><span>Isi Pesan / Koordinat Lokasi</span><textarea name="body" required placeholder="Jelaskan detail pengaduan, kronologi, perkiraan kedalaman, atau koordinat GPS jika ada..."/></label><div className="contact-submit-row"><span>Data terlindungi protokol privasi desa</span><button type="submit" disabled={busy}>{busy ? "Mengirim..." : "Kirim Pesan"}</button></div>{notice && <p className="msg-err" role="status">{notice}</p>}</div></form>
      <div className="contact-side"><section className="contact-card official-card"><div className="contact-card-title"><div><span>SALURAN RESMI</span><h2>Pemerintah Desa</h2></div><b>♜</b></div><ContactInfo label="Alamat Balai Desa" title="Balai Desa Batu Menyan" text="Kecamatan Teluk Pandan, Kabupaten Pesawaran, Lampung 35450"/><ContactInfo label="Jam Operasional" title="Senin - Jumat (08.00 – 15.30 WIB)" text="Layanan Tanggap Darurat Pesisir: 24 Jam Non-Stop"/><ContactInfo label="Telepon / WhatsApp Desa" title="+62 821-7890-4421" text="Layanan Cepat Hotline Nelayan & Wisata"/><ContactInfo label="Surat Elektronik (Email)" title="pemdes@batumenyan.desa.id" text="gis@webgis-petang.id"/></section></div>
    </div>
    <section className="contact-faq"><div className="contact-container"><span className="contact-kicker">PUSAT BANTUAN CEPAT</span><h2>Pertanyaan Umum (FAQ) WebGIS PETANG</h2><p className="faq-intro">Panduan navigasi, akurasi batimetri, dan permohonan data spasial untuk warga lokal maupun wisatawan.</p><div className="faq-grid"><Faq title="Apakah data kedalaman dapat diakses umum?" text="Ya, visualisasi peta batimetri dan kontur kedalaman terbuka melalui menu Peta Interaktif."/><Faq title="Bagaimana cara mengunduh data GeoJSON?" text="Kirim permohonan resmi melalui formulir kontak dengan memilih kategori Permohonan Data GeoJSON."/><Faq title="Bagaimana melaporkan bahaya navigasi?" text="Sertakan koordinat GPS dan detail lokasi pada formulir agar dapat diverifikasi pengelola."/><Faq title="Bagaimana kerja sama wisata bahari?" text="Pilih kategori Kerja Sama Pariwisata Pesisir dan jelaskan kebutuhan Anda secara lengkap."/></div></div></section>
  </section>;
}

function Field({ label, name, placeholder, type = "text" }: { label: string; name: string; placeholder: string; type?: string }) { return <label className="contact-field"><span>{label}</span><div className="contact-input"><input name={name} type={type} required={name === "name"} placeholder={placeholder}/></div></label>; }
function ContactInfo({ label, title, text }: { label: string; title: string; text: string }) { const website = /surat elektronik|email/i.test(label); return <div className="contact-info"><div><span>{website ? "Situs Web" : label}</span><strong>{website ? "WebGIS PETANG" : title}</strong><p>{website ? "Portal informasi geospasial Desa Batu Menyan" : text}</p></div></div>; }
function Faq({ title, text }: { title: string; text: string }) { return <details className="faq-item"><summary><h3>{title}</h3><span className="faq-toggle">+</span></summary><p>{text}</p></details>; }
