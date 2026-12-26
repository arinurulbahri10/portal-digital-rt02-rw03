import { CalendarDays, CreditCard, FileText, ReceiptText, Search } from "lucide-react";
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
  const activeMonths = Array.from(
    new Set(
      periods
        .filter(period => period.status_periode === "diterbitkan" || period.status_periode === "aktif")
        .map(period => String(period.tanggal_mulai || "").slice(0, 7))
        .filter(month => /^\\d{4}-\\d{2}$/.test(month)),
    ),
  ).sort((a, b) => a.localeCompare(b));
  const formatMonth = (month: string) => {
    const [year, monthNumber] = month.split("-").map(Number);
    return new Intl.DateTimeFormat("id-ID", {
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(Date.UTC(year, monthNumber - 1, 1)));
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
          <label className="payment-filter-control">
            <FileText className="payment-filter-icon" size={16} aria-hidden="true" />
            <select className="payment-filter-select payment-filter-bill" aria-label="Filter tagihan" value={paymentTypeFilter} onChange={event => onPaymentTypeFilterChange(event.target.value)}>
              <option value="semua">Tagihan</option>
              {tagihanPeriods.map(period => (
                <option key={period.id} value={String(period.id)}>
                  {period.kode_periode || period.nama_periode}
                </option>
              ))}
            </select>
          </label>
          <label className="payment-filter-control">
            <CalendarDays className="payment-filter-icon" size={16} aria-hidden="true" />
            <select className="payment-filter-select payment-filter-period" aria-label="Filter periode pembayaran" value={paymentPeriodFilter} onChange={event => onPaymentPeriodFilterChange(event.target.value)}>
              <option value="semua">Periode</option>
              {activeMonths.map(month => (
                <option key={month} value={month}>
                  {formatMonth(month)}
                </option>
              ))}
            </select>
          </label>
          <label className="payment-filter-control">
            <CreditCard className="payment-filter-icon" size={16} aria-hidden="true" />
            <select className="payment-filter-select payment-filter-method" aria-label="Filter metode pembayaran" value={paymentMethodFilter} onChange={event => onPaymentMethodFilterChange(event.target.value)}>
              <option value="semua">Metode</option>
              <option value="tunai">Tunai</option>
              <option value="qris">QRIS</option>
            </select>
          </label>
        </div>
      </div>
    </div>
  );
}
