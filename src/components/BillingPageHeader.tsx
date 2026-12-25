import { CalendarDays, Layers, Plus, ReceiptText } from "lucide-react";
import { PageHeading } from "./PageHeading";

type BillingTab = "periode" | "jenis";

type Props = {
  activeTab: BillingTab;
  onTabChange: (tab: BillingTab) => void;
  onCreatePeriod: () => void;
};

export function BillingPageHeader({ activeTab, onTabChange, onCreatePeriod }: Props) {
  return (
    <>
      <PageHeading
        icon={ReceiptText}
        title="Iuran & Tagihan"
        description="Kelola periode tagihan dan jenis iuran warga"
      />
      <div className="billing-tabs-shell">
        <nav className="billing-mobile-tabs billing-mobile-tabs-equal" aria-label="Navigasi iuran">
          <button type="button" className={activeTab === "periode" ? "active" : ""} aria-current={activeTab === "periode" ? "page" : undefined} onClick={() => onTabChange("periode")}>
            <CalendarDays size={17}/>Periode Tagihan
          </button>
          <button type="button" className={activeTab === "jenis" ? "active" : ""} aria-current={activeTab === "jenis" ? "page" : undefined} onClick={() => onTabChange("jenis")}>
            <Layers size={17}/>Jenis Iuran
          </button>
        </nav>
      </div>
      <button type="button" className="primary-small billing-page-create-period" onClick={onCreatePeriod}>
        <Plus size={16}/> Buat Periode
      </button>
    </>
  );
}
