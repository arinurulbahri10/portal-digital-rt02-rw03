import { ReceiptText, Search } from "lucide-react";
import type { Period } from "../types";

type PaymentHistoryToolbarProps = {
  filteredCount: number;
  totalCount: number;
  paymentTypeFilter: string;
  onPaymentTypeFilterChange: (value: string) => void;
  paymentSearch: string;
  onPaymentSearchChange: (value: string) => void;
  paymentPeriodFilter: string;
  onPaymentPeriodFilterChange: (value: string) => void;
  paymentMethodFilter: string;
  onPaymentMethodFilterChange: (value: string) => void;
  periods: Period[];
};

export function PaymentHistoryToolbar({
  filteredCount,
  totalCount,
  paymentTypeFilter,
  onPaymentTypeFilterChange,
  paymentSearch,
  onPaymentSearchChange,
  paymentPeriodFilter,
  onPaymentPeriodFilterChange,
  paymentMethodFilter,
  onPaymentMethodFilterChange,
  periods,
}: PaymentHistoryToolbarProps) {
  return (
    <div className="panel-heading payment-history-heading">
      <div className="payment-history-banner">
        <div className="payment-history-title">
          <span className="payment-history-icon"><ReceiptText size={19} /></span>
          <div>
            <h3>Riwayat Pembayaran</h3>
            <p>Menampilkan {filteredCount} dari {totalCount} catatan pembayaran</p>
          </div>
        </div>
      </div>
      <div className="payment-history-toolbar">
        <div className="payment-type-tabs">
          <button type="button" className={paymentTypeFilter === "semua" ? "active" : ""} onClick={() => onPaymentTypeFilterChange("semua")}>Semua</button>
          <button type="button" className={paymentTypeFilter === "kas" ? "active" : ""} onClick={() => onPaymentTypeFilterChange("kas")}>Kas RT</button>
          <button type="button" className={paymentTypeFilter === "kegiatan" ? "active" : ""} onClick={() => onPaymentTypeFilterChange("kegiatan")}>Kegiatan</button>
        </div>
        <div className="billing-filter-toolbar">
          <div className="search-box">
            <Search size={15} />
            <input value={paymentSearch} onChange={event => onPaymentSearchChange(event.target.value)} placeholder="Cari nama / kode KK / kwitansi" />
          </div>
          <select aria-label="Filter periode pembayaran" value={paymentPeriodFilter} onChange={event => onPaymentPeriodFilterChange(event.target.value)}>
            <option value="semua">Semua periode</option>
            {periods.map(period => <option key={period.id} value={String(period.id)}>{period.nama_periode}</option>)}
          </select>
          <select aria-label="Filter metode pembayaran" value={paymentMethodFilter} onChange={event => onPaymentMethodFilterChange(event.target.value)}>
            <option value="semua">Semua metode</option>
            <option value="tunai">Tunai</option>
            <option value="qris">QRIS</option>
            <option value="transfer">Transfer</option>
          </select>
        </div>
      </div>
    </div>
  );
}
