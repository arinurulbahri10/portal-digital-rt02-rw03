import { CalendarDays, Layers, ReceiptText } from "lucide-react";

type BillingTab = "periode" | "jenis";

type Props = {
  activeTab: BillingTab;
  onTabChange: (tab: BillingTab) => void;
};

export function BillingPageHeader({ activeTab, onTabChange }: Props) {
  return (
    <>
      <header className="billing-page-heading page-standard-heading">
        <div className="billing-page-heading-icon"><ReceiptText size={22}/></div>
        <div className="billing-page-heading-copy">
          <h2>Iuran &amp; Tagihan</h2>
          <p>Kelola periode tagihan dan jenis iuran warga</p>
        </div>
      </header>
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
    </>
  );
}
