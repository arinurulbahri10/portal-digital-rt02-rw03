import { FileText, Home, Layers, Users, Wallet } from "lucide-react";
import { MobileNavSolidIcon } from "./icons/MobileNavSolidIcons";

type MobileBottomNavProps = {
  active: string;
  onNavigate: (target: string) => void;
};

const primaryItems = [
  ["Dashboard", Home, "Beranda", "home"],
  ["Data Keluarga", Users, "Keluarga", "users"],
  ["Iuran & Tagihan", FileText, "Iuran", "file-text"],
  ["Pembayaran", Wallet, "Bayar", "wallet"]
] as const;

export function MobileBottomNav({ active, onNavigate }: MobileBottomNavProps) {
  const moreActive = active === "Lainnya" || !primaryItems.some(([target]) => target === active);

  return (
    <nav className="mobile-bottom-nav" aria-label="Navigasi utama">
      {primaryItems.map(([target, Icon, label, solidName]) => {
        const isActive = active === target;

        return (
          <button
            type="button"
            key={target}
            className={isActive ? "active" : ""}
            aria-current={isActive ? "page" : undefined}
            onClick={() => onNavigate(target)}
          >
            {isActive ? <MobileNavSolidIcon name={solidName} /> : <Icon size={19} />}
            <span>{label}</span>
          </button>
        );
      })}
      <button
        type="button"
        className={moreActive ? "active" : ""}
        aria-current={moreActive ? "page" : undefined}
        onClick={() => onNavigate("Lainnya")}
      >
        {moreActive ? <MobileNavSolidIcon name="layers" /> : <Layers size={19} />}
        <span>Lainnya</span>
      </button>
    </nav>
  );
}
