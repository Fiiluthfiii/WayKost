"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SITE } from "@/lib/site";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: fd.get("email"), password: fd.get("password") }),
      });
      if (res.ok) {
        router.push("/admin/dashboard");
        router.refresh();
        return;
      }
      const json = await res.json().catch(() => ({}));
      setError(json.error ?? "Email atau kata sandi salah.");
    } catch {
      setError("Tidak bisa terhubung ke server. Periksa koneksi internet lalu coba lagi.");
    }
    setBusy(false);
  }

  return (
    <main className="s s-login">
      <section className="s-login-side" aria-label="Tentang ruang operator">
        <Link href="/" className="s-login-brand" aria-label="WayKost, kembali ke beranda">
          <Image src="/logo/logo-waykost.png" alt="" width={44} height={40} priority />
          <span>
            <b>{SITE.name}</b>
            <small>{SITE.village} · {SITE.hamlet}</small>
          </span>
        </Link>

        <div className="s-login-copy">
          <p className="s-login-kicker">Ruang operator</p>
          <h2>Kelola data kost Dusun 7 dari satu tempat.</h2>
          <ul>
            <li>Tambah dan perbarui data kost beserta fotonya</li>
            <li>Tandai titik lokasi kost di peta</li>
            <li>Atur kamar kosong supaya warga dapat info terbaru</li>
          </ul>
        </div>

        <p className="s-login-foot">Halaman ini khusus operator dusun. Warga bisa langsung melihat <Link href="/kost">daftar kost</Link> tanpa masuk.</p>
      </section>

      <section className="s-login-main">
        <form className="s-login-form" onSubmit={submit}>
          <div className="s-login-head">
            <h1>Masuk operator</h1>
            <p>Gunakan email dan kata sandi yang terdaftar.</p>
          </div>

          {error && <p className="s-login-error" role="alert">{error}</p>}

          <label className="s-input-label">
            <span>Email</span>
            <input name="email" type="email" required autoComplete="username" placeholder="nama@email.com" autoFocus />
          </label>

          <label className="s-input-label">
            <span>Kata sandi</span>
            <span className="s-password">
              <input name="password" type={showPassword ? "text" : "password"} required autoComplete="current-password" placeholder="Kata sandi" />
              <button
                type="button"
                className="s-password-toggle"
                onClick={() => setShowPassword((v) => !v)}
                aria-pressed={showPassword}
                aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
              >
                {showPassword ? "Sembunyikan" : "Tampilkan"}
              </button>
            </span>
          </label>

          <button type="submit" className="s-btn s-btn-blue s-login-submit" disabled={busy}>
            {busy ? "Memeriksa…" : "Masuk"}
          </button>

          <p className="s-login-help">Lupa kata sandi? Hubungi admin utama WayKost untuk mengatur ulang.</p>
        </form>

        <Link href="/" className="s-login-back">← Kembali ke beranda</Link>
      </section>
    </main>
  );
}
