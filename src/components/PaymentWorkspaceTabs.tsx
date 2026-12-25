import { useState, type ReactNode } from "react";
import { WalletCards, ReceiptText } from "lucide-react";

type Props = {
  entryContent: ReactNode;
  historyContent: ReactNode;
};

export function PaymentWorkspaceTabs({ entryContent, historyContent }: Props) {
  const [activeTab, setActiveTab] = useState<"entry" | "history">("entry");

  return (
    <section className="payment-workspace" aria-label="Menu pembayaran">
      <div className="payment-workspace-tabs" role="tablist" aria-label="Bagian pembayaran">
        <button
          type="button"
          role="tab"
          id="payment-entry-tab"
          aria-selected={activeTab === "entry"}
          aria-controls="payment-entry-panel"
          className={activeTab === "entry" ? "active" : ""}
          onClick={() => setActiveTab("entry")}
        >
          <WalletCards size={18} />
          <span>Catat Pembayaran</span>
        </button>
        <button
          type="button"
          role="tab"
          id="payment-history-tab"
          aria-selected={activeTab === "history"}
          aria-controls="payment-history-tab-panel"
          className={activeTab === "history" ? "active" : ""}
          onClick={() => setActiveTab("history")}
        >
          <ReceiptText size={18} />
          <span>Riwayat Pembayaran</span>
        </button>
      </div>

      <div
        id="payment-entry-panel"
        role="tabpanel"
        aria-labelledby="payment-entry-tab"
        hidden={activeTab !== "entry"}
        className="payment-workspace-panel"
      >
        {entryContent}
      </div>
      <div
        id="payment-history-tab-panel"
        role="tabpanel"
        aria-labelledby="payment-history-tab"
        hidden={activeTab !== "history"}
        className="payment-workspace-panel"
      >
        {historyContent}
      </div>
    </section>
  );
}
