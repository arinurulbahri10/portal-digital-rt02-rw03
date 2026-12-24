import { CalendarDays, Layers, ReceiptText } from "lucide-react";
import { PageHeading } from "./PageHeading";
import type { Role } from "../types";

type BillingTab = "periode" | "jenis";

type Props = {
  activeTab: BillingTab;
  onTabChange: (tab: BillingTab) => void;
  role: Role | null;
};

export function BillingPageHeader({ activeTab, onTabChange, role }: Props) {
  return (
    <>
      <PageHeading
        icon={ReceiptText}
        title="Iuran & Tagihan"
        description={role === "bendahara" ? "Lihat tagihan dan buat periode iuran" : "Kelola periode tagihan dan jenis iuran warga"}
      />
      <div className="billing-tabs-shell">
        <nav className="billing-mobile-tabs billing-mobile-tabs-equal" aria-label="Navigasi iuran">
          <button type="button" className={activeTab === "periode" ? "active" : ""} aria-current={activeTab === "periode" ? "page" : undefined} onClick={() => onTabChange("periode")}>
            <CalendarDays size={17}/>Periode Tagihan
          </button>
          {(role === "super_admin" || role === "admin") && <button type="button" className={activeTab === "jenis" ? "active" : ""} aria-current={activeTab === "jenis" ? "page" : undefined} onClick={() => onTabChange("jenis")}>
            <Layers size={17}/>Jenis Iuran
          </button>}
        </nav>
      </div>
    </>
  );
}
