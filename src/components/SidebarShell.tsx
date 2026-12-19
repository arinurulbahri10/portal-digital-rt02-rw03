import type { ReactNode } from "react";
import { Home, LogOut, ShieldCheck, X } from "lucide-react";

type SidebarShellProps = {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
};

export function SidebarShell({ open, onClose, children }: SidebarShellProps) {
  return (
    <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
      <div className="side-brand">
        <div className="brand-mark small-mark"><ShieldCheck size={21}/></div>
        <div><strong>Portal RT 02</strong><span>RW 03 · Pabuaran</span></div>
        <button type="button" className="icon-button mobile-close" aria-label="Tutup menu" onClick={onClose}>
          <X size={19}/>
        </button>
      </div>
      {children}
    </aside>
  );
}
