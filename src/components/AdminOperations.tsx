"use client";

import { useEffect, useState } from "react";

type Message = { id: string; name: string; email: string | null; phone: string | null; category: string; subject: string; body: string; status: string; createdAt: string };
type Log = { id: string; action: string; entity: string; createdAt: string; actor: { name: string; role: string } | null };
const date = (v: string) => new Date(v).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });

export default function AdminOperations({ mode = "messages" }: { mode?: "messages" | "logs" }) {
  const [messages, setMessages] = useState<Message[]>([]); const [logs, setLogs] = useState<Log[]>([]); const [tab, setTab] = useState<"messages" | "logs">(mode);
  async function load() { const [m, l] = await Promise.all([fetch("/api/admin/messages", { cache: "no-store" }), fetch("/api/admin/activity", { cache: "no-store" })]); if (m.ok) setMessages(await m.json()); if (l.ok) setLogs(await l.json()); }
  useEffect(() => { load(); }, []);
  async function updateStatus(id: string, status: string) { const res = await fetch(`/api/admin/messages/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) }); if (res.ok) load(); }
  return <section className="ops-panel">
    <div className="ops-head"><div><span className="stat-kicker">{mode === "logs" ? "AUDIT SISTEM" : "PUSAT OPERASIONAL"}</span><h2>{mode === "logs" ? "Log Aktivitas Sistem" : "Pesan Masuk"}</h2></div>{mode === "messages" && <div className="ops-tabs"><button className="selected">Pesan ({messages.filter((m) => m.status === "UNREAD").length})</button></div>}</div>
    {tab === "messages" ? <div className="ops-list">{messages.length ? messages.map((m) => <article className={`ops-message ${m.status === "UNREAD" ? "unread" : ""}`} key={m.id}><div><b>{m.subject}</b><span>{m.name} · {m.email || m.phone || "Kontak tidak dicantumkan"} · {date(m.createdAt)}</span><p>{m.body}</p></div><select value={m.status} onChange={(e) => updateStatus(m.id, e.target.value)}><option value="UNREAD">Belum dibaca</option><option value="READ">Dibaca</option><option value="REPLIED">Sudah dibalas</option><option value="ARCHIVED">Diarsipkan</option></select></article>) : <p className="empty-state">Belum ada pesan masuk.</p>}</div> : <div className="ops-list">{logs.length ? logs.map((l) => <article className="ops-log" key={l.id}><i>●</i><div><b>{l.action.replaceAll("_", " ")}</b><span>{l.entity} · {l.actor?.name ?? "Pengunjung"} · {date(l.createdAt)}</span></div></article>) : <p className="empty-state">Belum ada aktivitas.</p>}</div>}
  </section>;
}
