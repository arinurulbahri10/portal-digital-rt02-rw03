import { CircleHelp, LogOut } from "lucide-react";
import { nav } from "../constants/navigation";
import type { Role } from "../types";
import { SidebarShell } from "./SidebarShell";
import { getVisibleModules } from "../utils/roleAccess";

type PortalSidebarProps = {
  open: boolean;
  active: string;
  role: Role | null;
  onClose: () => void;
  onNavigate: (target: string) => void;
  onSignOut: () => void;
};

export function PortalSidebar({
  open,
  active,
  role,
  onClose,
  onNavigate,
  onSignOut,
}: PortalSidebarProps) {
  return (
    <SidebarShell open={open} onClose={onClose}>
      <p className="nav-caption">MENU UTAMA</p>
      <nav>
        {nav.filter(([label]) => getVisibleModules(role).includes(label as Parameters<typeof getVisibleModules>[0] extends never ? never : any)).map(([label, Icon]) => (
          <button
            key={label}
            className={`nav-item ${active === label ? "active" : ""}`}
            onClick={() => onNavigate(label)}
          >
            <Icon size={18}/>
            <span>{label}</span>
          </button>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="help-card">
          <CircleHelp size={18}/>
          <div><b>Portal Pengurus</b><span>Administrasi dan keuangan RT.</span></div>
        </div>
        <button className="nav-item logout" onClick={onSignOut}>
          <LogOut size={18}/> Keluar
        </button>
      </div>
    </SidebarShell>
  );
}
