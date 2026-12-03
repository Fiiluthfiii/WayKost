"use client";

import { useState } from "react";

export default function ContactSection() {
  const [notice, setNotice] = useState("");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true); setNotice(""); setError(false);
    try {
      const response = await fetch("/api/contact", { method: "POST", body: new FormData(form) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error ?? "Pesan gagal dikirim.");
      form.reset(); setNotice("Pesan berhasil dikirim.");
    } catch (reason) {
      setError(true); setNotice(reason instanceof Error ? reason.message : "Pesan belum dapat dikirim.");
    } finally { setBusy(false); }
  }

  return <section className="contact-page" id="kontak">
    {notice && <div className={`contact-toast ${error ? "error" : "success"}`} role="status"><span>{error ? "!" : "✓"}</span><p>{notice}</p><button type="button" onClick={() => setNotice("")} aria-label="Tutup notifikasi">×</button></div>}
    <div className="contact-hero"><div className="contact-container"><span className="contact-kicker">LAYANAN INFORMASI KOST WAY HUWI</span><h1>Hubungi Pengelola Kost Way Huwi</h1><p>Sampaikan pertanyaan, koreksi data hunian, atau informasi pendaftaran kost di Dusun 7 Way Huwi.</p></div></div>
    <div className="contact-container contact-layout">
      <form className="contact-form" onSubmit={submit}><div className="contact-form-head"><div><span>FORMULIR INTERAKTIF</span><h2>Kirim Pesan</h2></div><b>Data tersimpan di sistem</b></div><div className="contact-form-body"><div className="contact-fields-two"><Field label="Nama Lengkap" name="name" placeholder="Nama Anda"/><Field label="Nomor WhatsApp" name="phone" placeholder="08xx-xxxx-xxxx"/><Field label="Email" name="email" type="email" placeholder="nama@email.com"/></div><label className="contact-field"><span>Kategori</span><div className="contact-input"><select name="category" defaultValue="Pertanyaan Umum"><option>Pertanyaan Umum</option><option>Koreksi Data Kost</option><option>Pendaftaran Kost</option><option>Pengaduan</option></select></div></label><label className="contact-field"><span>Judul Pesan</span><input name="subject" required placeholder="Ringkasan pesan"/></label><label className="contact-field contact-message"><span>Isi Pesan</span><textarea name="body" required placeholder="Tuliskan pesan Anda..."/></label><div className="contact-submit-row"><span>Mohon sertakan nama kost atau lokasi bila relevan.</span><button type="submit" disabled={busy}>{busy ? "Mengirim..." : "Kirim Pesan"}</button></div></div></form>
      <div className="contact-side"><section className="contact-card official-card"><div className="contact-card-title"><div><span>SALURAN RESMI</span><h2>Pengelola WayKost</h2></div><b>✦</b></div><ContactInfo label="Wilayah Layanan" title="Dusun 7, Desa Way Huwi" text="Kecamatan Jati Agung, Kabupaten Lampung Selatan"/><ContactInfo label="Jam Operasional" title="Senin - Jumat, 08.00 - 16.00 WIB" text="Pertanyaan publik ditinjau oleh operator."/><ContactInfo label="Kontak Pengelola" title="Gunakan formulir di samping" text="Sertakan nama kost atau lokasi agar mudah diverifikasi."/></section></div>
    </div>
    <section className="contact-faq"><div className="contact-container"><span className="contact-kicker">PUSAT BANTUAN CEPAT</span><h2>Pertanyaan Umum WayKost</h2><p className="faq-intro">Gunakan formulir untuk koreksi data, pertanyaan hunian, atau pendaftaran kost baru.</p><div className="faq-grid"><Faq title="Bagaimana mendaftarkan kost?" text="Kirim data hunian melalui formulir atau gunakan menu tambah kost pada panel admin."/><Faq title="Bagaimana mengoreksi data kost?" text="Sertakan nama kost dan detail perubahan agar operator dapat memverifikasi data."/><Faq title="Apakah data peta berasal dari database?" text="Ya. Titik dan informasi kost yang tampil berasal dari data yang sudah dipublikasikan."/></div></div></section>
  </section>;
}

function Field({ label, name, placeholder, type = "text" }: { label: string; name: string; placeholder: string; type?: string }) { return <label className="contact-field"><span>{label}</span><div className="contact-input"><input name={name} type={type} required={name === "name"} placeholder={placeholder}/></div></label>; }
function ContactInfo({ label, title, text }: { label: string; title: string; text: string }) { return <div className="contact-info"><div><span>{label}</span><strong>{title}</strong><p>{text}</p></div></div>; }
function Faq({ title, text }: { title: string; text: string }) { return <details className="faq-item"><summary><h3>{title}</h3><span className="faq-toggle">+</span></summary><p>{text}</p></details>; }
