"use client";

import { useState } from "react";

const CATEGORIES = ["Pertanyaan Umum", "Pendaftaran Kost", "Koreksi Data Kost", "Pengaduan"];

// Formulir pesan ke operator dusun. Disimpan lewat /api/contact.
export default function ContactSection() {
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    if (!String(data.get("phone") ?? "").trim() && !String(data.get("email") ?? "").trim()) {
      setNotice({ ok: false, text: "Isi nomor WhatsApp atau email supaya operator bisa membalas." });
      return;
    }
    setBusy(true); setNotice(null);
    try {
      const response = await fetch("/api/contact", { method: "POST", body: data });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error ?? "Pesan gagal dikirim.");
      form.reset();
      setNotice({ ok: true, text: "Pesan terkirim. Operator akan membalas lewat WhatsApp atau email yang Anda isi." });
    } catch (reason) {
      setNotice({ ok: false, text: reason instanceof Error ? reason.message : "Pesan belum dapat dikirim." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="s-form" onSubmit={submit} noValidate={false}>
      <h2>Kirim pesan</h2>
      <p className="s-muted">Tanda <span aria-hidden="true">*</span> wajib diisi.</p>

      <label className="s-input-label">
        <span>Nama lengkap *</span>
        <input name="name" required maxLength={100} autoComplete="name" />
      </label>
      <div className="s-form-row">
        <label className="s-input-label">
          <span>Nomor WhatsApp</span>
          <input name="phone" type="tel" inputMode="tel" maxLength={30} autoComplete="tel" placeholder="08xx xxxx xxxx" />
        </label>
        <label className="s-input-label">
          <span>Email</span>
          <input name="email" type="email" maxLength={120} autoComplete="email" placeholder="nama@email.com" />
        </label>
      </div>
      <p className="s-hint">Isi salah satu: WhatsApp atau email, untuk balasan dari operator.</p>

      <label className="s-input-label">
        <span>Keperluan</span>
        <select name="category" defaultValue={CATEGORIES[0]}>
          {CATEGORIES.map((item) => <option key={item}>{item}</option>)}
        </select>
      </label>
      <label className="s-input-label">
        <span>Judul *</span>
        <input name="subject" required maxLength={150} placeholder="Contoh: Mendaftarkan Kost Melati" />
      </label>
      <label className="s-input-label">
        <span>Pesan *</span>
        <textarea name="body" required rows={6} maxLength={5000} placeholder="Sebutkan nama kost dan alamatnya bila pesan Anda tentang kost tertentu." />
      </label>

      {notice && <p className={`s-notice ${notice.ok ? "is-ok" : "is-err"}`} role={notice.ok ? "status" : "alert"}>{notice.text}</p>}
      <button type="submit" className="s-btn s-btn-blue" disabled={busy}>{busy ? "Mengirim…" : "Kirim pesan"}</button>
    </form>
  );
}
