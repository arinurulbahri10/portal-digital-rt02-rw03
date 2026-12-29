import { FileText, Home, Layers, Users, Wallet } from "lucide-react";
import {
  BottomNavHomeSolid,
  BottomNavUsersSolid,
  BottomNavFileTextSolid,
  BottomNavWalletSolid,
  BottomNavLayersSolid,
} from "./icons/BottomNavSolidIcons";

type MobileBottomNavProps = {
  active: string;
  onNavigate: (target: string) => void;
};

const primaryItems = [
  ["Dashboard", Home, BottomNavHomeSolid, "Beranda"],
  ["Data Keluarga", Users, BottomNavUsersSolid, "Keluarga"],
  ["Iuran & Tagihan", FileText, BottomNavFileTextSolid, "Iuran"],
  ["Pembayaran", Wallet, BottomNavWalletSolid, "Bayar"]
] as const;

export function MobileBottomNav({ active, onNavigate }: MobileBottomNavProps) {
  const moreActive = active === "Lainnya" || !primaryItems.some(([target]) => target === active);

  return (
    <nav className="mobile-bottom-nav" aria-label="Navigasi utama">
      {primaryItems.map(([target, OutlineIcon, SolidIcon, label]) => {
        const isActive = active === target;
        const Icon = isActive ? SolidIcon : OutlineIcon;

        return (
          <button
            type="button"
            key={target}
            className={isActive ? "active" : ""}
            aria-current={isActive ? "page" : undefined}
            onClick={() => onNavigate(target)}
          >
            <Icon size={19} aria-hidden="true" />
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
        {moreActive
          ? <BottomNavLayersSolid width={19} height={19} aria-hidden="true" />
          : <Layers size={19} aria-hidden="true" />}
        <span>Lainnya</span>
      </button>
    </nav>
  );
}
