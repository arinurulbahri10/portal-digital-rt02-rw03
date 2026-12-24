import { FileText, Home, Layers, Megaphone, Users, Wallet } from "lucide-react";
import type { Role } from "../types";
import { visibleRolePages } from "../auth/roleAccess";

type MobileBottomNavProps = {
  active: string;
  role: Role | null;
  onNavigate: (target: string) => void;
};

const primaryItems = [
  ["Dashboard", Home, "Beranda"],
  ["Data Keluarga", Users, "Keluarga"],
  ["Iuran & Tagihan", FileText, "Iuran"],
  ["Pembayaran", Wallet, "Bayar"],
  ["Pengumuman", Megaphone, "Info"],
] as const;

export function MobileBottomNav({ active, role, onNavigate }: MobileBottomNavProps) {
  const visible = visibleRolePages(role);
  const items = primaryItems.filter(([target]) => visible.includes(target)).slice(0, 4);
  const moreActive = active === "Lainnya" || !items.some(([target]) => target === active);

  return (
    <nav className="mobile-bottom-nav" aria-label="Navigasi utama">
      {items.map(([target, Icon, label]) => (
        <button
          type="button"
          key={target}
          className={active === target ? "active" : ""}
          aria-current={active === target ? "page" : undefined}
          onClick={() => onNavigate(target)}
        >
          <Icon size={19}/><span>{label}</span>
        </button>
      ))}
      <button
        type="button"
        className={moreActive ? "active" : ""}
        aria-current={moreActive ? "page" : undefined}
        onClick={() => onNavigate("Lainnya")}
      >
        <Layers size={19}/><span>Lainnya</span>
      </button>
    </nav>
  );
}
