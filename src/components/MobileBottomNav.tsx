import { FileText, Home, Layers, Users, Wallet } from "lucide-react";

type MobileBottomNavProps = {
  active: string;
  onNavigate: (target: string) => void;
};

const primaryItems = [
  ["Dashboard", Home, "Beranda"],
  ["Data Keluarga", Users, "Keluarga"],
  ["Iuran & Tagihan", FileText, "Iuran"],
  ["Pembayaran", Wallet, "Bayar"]
] as const;

export function MobileBottomNav({ active, onNavigate }: MobileBottomNavProps) {
  const moreActive = active === "Lainnya" || !primaryItems.some(([target]) => target === active);

  return (
    <nav className="mobile-bottom-nav" aria-label="Navigasi utama">
      {primaryItems.map(([target, Icon, label]) => (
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
