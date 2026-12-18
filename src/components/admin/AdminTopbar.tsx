import DashboardIcon, { type IconName } from "@/app/admin/dashboard/DashboardIcon";

/** Bar atas panel admin: jejak halaman di kiri, nama admin yang sedang masuk di kanan. */
export default function AdminTopbar({ icon, title, userName }: { icon: IconName; title: string; userName: string }) {
  const initial = userName.trim().charAt(0).toUpperCase() || "A";
  return (
    <header className="wkd-topbar">
      <div className="wkd-crumb">
        <DashboardIcon name={icon} size={16} />
        <span className="wkd-crumb-text">Dusun 7 Way Huwi</span>
        <span className="wkd-crumb-sep">/</span>
        <strong>{title}</strong>
      </div>
      <div className="wkd-topbar-right">
        <div className="wkd-user">
          <div className="wkd-user-text">
            <p className="wkd-user-name">{userName}</p>
            <p className="wkd-user-role">Operator Dusun 7</p>
          </div>
          <div className="wkd-avatar" aria-hidden="true">{initial}</div>
        </div>
      </div>
    </header>
  );
}
