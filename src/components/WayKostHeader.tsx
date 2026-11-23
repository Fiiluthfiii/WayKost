"use client";

import Link from "next/link";
import { useState } from "react";
import "./waykost-header-mobile.css";

export default function WayKostHeader({ active }: { active?: "home" | "kost" | "map" | "about" }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <header className={`wk-header${open ? " is-menu-open" : ""}`}>
      <Link href="/" className="wk-logo">
        <span className="wk-logo-mark">WK</span>
        <span className="wk-logo-name">Kost Way Huwi<small>Dusun 7, Lampung Selatan</small></span>
      </Link>
      <button type="button" className="wk-menu-toggle" aria-label={open ? "Tutup menu" : "Buka menu"} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <span /><span /><span />
      </button>
      <nav className={open ? "is-open" : ""}>
        <Link onClick={close} className={active === "home" ? "active" : ""} href="/">Beranda</Link>
        <Link onClick={close} className={active === "kost" ? "active" : ""} href="/kost">Daftar Kost</Link>
        <Link onClick={close} className={active === "map" ? "active" : ""} href="/peta">Peta Kost</Link>
        <Link onClick={close} className={active === "about" ? "active" : ""} href="/about">Tentang</Link>
        <Link onClick={close} className="wk-mobile-admin-link" href="/admin/login">Masuk Admin</Link>
      </nav>
      <div className="wk-header-actions">
        <Link href="/admin/login" onClick={close} className="wk-admin-link">Masuk Admin</Link>
      </div>
    </header>
  );
}
