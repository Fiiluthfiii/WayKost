"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import DashboardIcon from "../dashboard/DashboardIcon";
export default function KostActions({ id, slug, published }: { id: string; slug: string; published: boolean }) {
  const router = useRouter();
  async function remove() { if (!window.confirm("Hapus data kost ini dari direktori?")) return; const response = await fetch(`/api/admin/kost/${id}`, { method: "DELETE" }); if (response.ok) router.refresh(); else window.alert("Data kost gagal dihapus."); }
  return <div className="kost-actions">{published && <Link href={`/kost/${slug}`} title="Lihat halaman publik" aria-label="Lihat halaman publik"><DashboardIcon name="eye" size={17} /></Link>}<Link href={`/admin/kost/${id}/edit`} title="Edit data" aria-label="Edit data"><DashboardIcon name="edit" size={17} /></Link><button type="button" onClick={remove} title="Hapus data" aria-label="Hapus data"><DashboardIcon name="trash" size={17} /></button></div>;
}
