import AdminMobileSidebar from "@/components/AdminMobileSidebar";
import { countUnreadMessages } from "@/lib/messages";
import "../dashboard/mobile.css";

export default async function AdminKostLayout({ children }: { children: React.ReactNode }) {
  const unreadMessages = await countUnreadMessages();
  return <><AdminMobileSidebar unread={unreadMessages} />{children}</>;
}
