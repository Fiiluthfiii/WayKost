import AdminMobileSidebar from "@/components/AdminMobileSidebar";
import "../dashboard/mobile.css";

export default function AdminKostLayout({ children }: { children: React.ReactNode }) {
  return <><AdminMobileSidebar />{children}</>;
}
