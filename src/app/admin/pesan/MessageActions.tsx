"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Status = "UNREAD" | "READ" | "REPLIED" | "ARCHIVED";

/** Ubah nomor lokal (08…, 8…, +62…) jadi format wa.me (62…). */
function waNumber(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("62")) return digits;
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("8")) return `62${digits}`;
  return digits;
}

export default function MessageActions({ id, status, phone, email, name, subject, listHref }: {
  id: string;
  status: Status;
  phone: string | null;
  email: string | null;
  name: string;
  subject: string;
  listHref: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const autoRead = useRef<string | null>(null);

  async function setStatus(next: Status, auto = false) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/messages/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next, auto }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error ?? "Status pesan gagal diubah.");
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Status pesan gagal diubah.");
    } finally {
      setBusy(false);
    }
  }

  // Pesan yang dibuka otomatis ditandai sudah dibaca (sekali per pesan).
  useEffect(() => {
    if (status === "UNREAD" && autoRead.current !== id) {
      autoRead.current = id;
      void setStatus("READ", true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, status]);

  async function remove() {
    if (!window.confirm(`Hapus pesan "${subject}" secara permanen? Pesan yang dihapus tidak bisa dikembalikan.`)) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/messages/${id}`, { method: "DELETE" });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error ?? "Pesan gagal dihapus.");
      }
      router.push(listHref);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Pesan gagal dihapus.");
      setBusy(false);
    }
  }

  const greeting = `Halo ${name}, terima kasih sudah menghubungi operator WayKost Dusun 7 tentang "${subject}".`;
  const waHref = phone && waNumber(phone).length >= 9 ? `https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(greeting)}` : null;
  const mailHref = email ? `mailto:${email}?subject=${encodeURIComponent(`Balasan: ${subject}`)}&body=${encodeURIComponent(`${greeting}\n\n`)}` : null;

  return (
    <div className="adm-msg-actions">
      <div className="adm-msg-reply">
        {waHref && <a href={waHref} target="_blank" rel="noopener noreferrer" className="adm-btn adm-btn-wa">Balas lewat WhatsApp</a>}
        {mailHref && <a href={mailHref} className="adm-btn adm-btn-primary">Balas lewat email</a>}
        {!waHref && !mailHref && <p className="adm-msg-note">Pengirim tidak meninggalkan kontak yang bisa dibalas.</p>}
      </div>
      <div className="adm-msg-status">
        {status !== "REPLIED" && <button type="button" className="adm-btn" disabled={busy} onClick={() => setStatus("REPLIED")}>Tandai sudah dibalas</button>}
        {status !== "UNREAD" && status !== "ARCHIVED" && <button type="button" className="adm-btn" disabled={busy} onClick={() => setStatus("UNREAD")}>Tandai belum dibaca</button>}
        {status === "ARCHIVED"
          ? <button type="button" className="adm-btn" disabled={busy} onClick={() => setStatus("READ")}>Kembalikan ke kotak masuk</button>
          : <button type="button" className="adm-btn" disabled={busy} onClick={() => setStatus("ARCHIVED")}>Arsipkan</button>}
        <button type="button" className="adm-btn adm-btn-danger" disabled={busy} onClick={remove}>Hapus</button>
      </div>
      {error && <p className="adm-error" role="alert">{error}</p>}
    </div>
  );
}
