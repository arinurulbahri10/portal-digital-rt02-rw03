import { ReceiptText, Search } from "lucide-react";
import type { Bill, Payment, Period } from "../types";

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
  bills: Bill[];
  payments: Payment[];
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
  bills,
  payments,
}: PaymentHistoryToolbarProps) {
  const paidPeriodIds = new Set(
    payments
      .map(payment => bills.find(bill => bill.id === payment.tagihan_iuran_id)?.periode_iuran_id)
      .filter((id): id is number => typeof id === "number"),
  );
  const tagihanPeriods = periods.filter(period => paidPeriodIds.has(period.id));
  const dateRanges = Array.from(
    new Map(tagihanPeriods.map(period => {
      const value = period.tanggal_mulai + "|" + period.tanggal_akhir;
      return [value, { value, start: period.tanggal_mulai, end: period.tanggal_akhir }] as const;
    })).values(),
  );
  const formatDate = (value: string) => {
    if (!value) return "—";
    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(value + "T00:00:00Z"));
  };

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
        <div className="payment-history-search">
          <div className="search-box">
            <Search size={18} />
            <input
              value={paymentSearch}
              onChange={event => onPaymentSearchChange(event.target.value)}
              placeholder="Cari nama / kode KK / kwitansi"
              aria-label="Cari riwayat pembayaran"
            />
          </div>
        </div>
        <div className="payment-history-filters">
          <select aria-label="Filter tagihan" value={paymentTypeFilter} onChange={event => onPaymentTypeFilterChange(event.target.value)}>
            <option value="semua">Tagihan</option>
            {tagihanPeriods.map(period => (
              <option key={period.id} value={String(period.id)}>
                {period.kode_periode || period.nama_periode}
              </option>
            ))}
          </select>
          <select aria-label="Filter periode pembayaran" value={paymentPeriodFilter} onChange={event => onPaymentPeriodFilterChange(event.target.value)}>
            <option value="semua">Periode</option>
            {dateRanges.map(range => (
              <option key={range.value} value={range.value}>
                {formatDate(range.start)} – {formatDate(range.end)}
              </option>
            ))}
          </select>
          <select aria-label="Filter metode pembayaran" value={paymentMethodFilter} onChange={event => onPaymentMethodFilterChange(event.target.value)}>
            <option value="semua">Metode</option>
            <option value="tunai">Tunai</option>
            <option value="qris">QRIS</option>
          </select>
        </div>
      </div>
    </div>
  );
}
