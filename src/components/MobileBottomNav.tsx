import { FileText, Home, Layers, Users, Wallet } from "lucide-react";
import type { Role } from "../types";
import { canViewModule } from "../utils/roleAccess";

type MobileBottomNavProps = {
  role: Role | null;
  active: string;
  onNavigate: (target: string) => void;
};

const primaryItems = [
  ["Dashboard", Home, "Beranda"],
  ["Data Keluarga", Users, "Keluarga"],
  ["Iuran & Tagihan", FileText, "Iuran"],
  ["Pembayaran", Wallet, "Bayar"]
] as const;

export function MobileBottomNav({ role, active, onNavigate }: MobileBottomNavProps) {
  const visibleItems = primaryItems.filter(([target]) => canViewModule(role, target));
  const moreActive = active === "Lainnya" || !visibleItems.some(([target]) => target === active);

  return (
    <nav className="mobile-bottom-nav" aria-label="Navigasi utama">
      {visibleItems.map(([target, Icon, label]) => (
        <button
          type="button"
          key={target}
          className={active === target ? "active" : ""}
          aria-current={active === target ? "page" : undefined}
          onClick={() => onNavigate(target)}
        >
          <Icon size={19}/>
          <span>{label}</span>
        </button>
      ))}
      <button
        type="button"
        className={moreActive ? "active" : ""}
        aria-current={moreActive ? "page" : undefined}
        onClick={() => onNavigate("Lainnya")}
      >
        <Layers size={19}/>
        <span>Lainnya</span>
      </button>
    </nav>
  );
}
