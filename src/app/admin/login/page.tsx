"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: fd.get("email"), password: fd.get("password") }),
    });
    if (res.ok) {
      const json = await res.json();
      router.push(json.role === "SUPER_ADMIN" ? "/super-admin" : "/admin/dashboard");
      router.refresh();
    } else {
      const json = await res.json().catch(() => ({}));
      setError(json.error ?? "Login gagal.");
      setBusy(false);
    }
  }

  return (
    <main className="login">
      <form className="card form" onSubmit={submit}>
        <h1>Masuk Admin</h1>
        <label>Email<input name="email" type="email" required autoComplete="username" /></label>
        <label>Kata sandi<input name="password" type="password" required autoComplete="current-password" /></label>
        <button className="btn btn-dark" disabled={busy}>{busy ? "Memeriksa…" : "Masuk"}</button>
        {error && <p className="msg-err" role="alert">{error}</p>}
      </form>
    </main>
  );
}
