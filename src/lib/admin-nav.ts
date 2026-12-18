import type { IconName } from "@/app/admin/dashboard/DashboardIcon";

/** Menu panel admin, dipakai sidebar desktop dan menu HP. */
export const ADMIN_NAV: { href: string; label: string; icon: IconName }[] = [
  { href: "/admin/dashboard", label: "Overview", icon: "dashboard" },
  { href: "/admin/kost", label: "Manajemen Kost", icon: "apartment" },
  { href: "/admin/kost/baru", label: "Tambah Kost Baru", icon: "addCircle" },
  { href: "/admin/pesan", label: "Pesan Masuk", icon: "mail" },
  { href: "/admin/aktivitas", label: "Log Aktivitas", icon: "activity" },
  { href: "/peta", label: "Peta Spasial GIS", icon: "map" },
  { href: "/admin/settings", label: "Pengaturan & Bantuan", icon: "settings" },
];
