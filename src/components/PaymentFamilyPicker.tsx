import { CheckCircle2, ChevronRight, Search, X } from "lucide-react";
import type { Bill, Family, Period } from "../types";

type Props = {
  open: boolean;
  bills: Bill[];
  families: Family[];
  periods: Period[];
  selectedBillIds: number[];
  search: string;
  onSearchChange: (value: string) => void;
  onClose: () => void;
  onConfirm: () => void;
  onToggleBill: (bill: Bill) => void;
  remainingAmount: (bill: Bill) => number;
  paymentStatus: (bill: Bill) => { label: string; className: string };
  isDisabled: (bill: Bill) => boolean;
  formatMoney: (amount: number) => string;
};

export function PaymentFamilyPicker({
  open, bills, families, periods, selectedBillIds, search,
  onSearchChange, onClose, onConfirm, onToggleBill,
  remainingAmount, paymentStatus, formatMoney,
}: Props) {
  if (!open) return null;

  const householdGroups = Array.from(
    bills.reduce((groups, bill) => {
      const current = groups.get(bill.id_kk) || [];
      current.push(bill);
      groups.set(bill.id_kk, current);
      return groups;
    }, new Map<number, Bill[]>()),
    ([idKk, householdBills]) => ({ idKk, bills: householdBills }),
  );

  const hasSearch = search.trim().length > 0;

  return (
    <div className="payment-family-picker-backdrop" role="presentation" onClick={onClose}>
      <section className="payment-family-picker-sheet" role="dialog" aria-modal="true" aria-labelledby="payment-family-picker-title" onClick={event => event.stopPropagation()}>
        <div className="payment-family-picker-grabber"/>
        <div className="payment-family-picker-header">
          <div>
            <span>Pilih keluarga yang akan membayar</span>
            <h3 id="payment-family-picker-title">Daftar Keluarga</h3>
          </div>
          <button type="button" aria-label="Tutup daftar keluarga" onClick={onClose}><X size={20}/></button>
        </div>
        <div className="payment-family-picker-search">
          <Search size={18}/>
          <input type="search" value={search} onChange={event => onSearchChange(event.target.value)} placeholder="Cari nama Kepala Keluarga / kode KK..."/>
        </div>
        <div className="payment-family-picker-meta">
          <b>{householdGroups.length} keluarga tersedia</b>
          <small>Memilih keluarga akan memuat seluruh tagihan yang belum lunas</small>
        </div>
        <div className="payment-family-picker-list">
          {householdGroups.map(group => {
            const family = families.find(item => item.id_kk === group.idKk);
            const selectedCount = group.bills.filter(bill => selectedBillIds.includes(bill.id)).length;
            const selected = selectedCount === group.bills.length;
            const periodNames = [...new Set(group.bills.map(bill =>
              periods.find(period => period.id === bill.periode_iuran_id)?.nama_periode || "Periode"
            ))];
            const totalRemaining = group.bills.reduce((total, bill) => total + remainingAmount(bill), 0);
            const statuses = group.bills.map(paymentStatus);
            const hasPartial = statuses.some(status => status.label === "Bayar sebagian");
            const hasOverdue = statuses.some(status => status.label === "Terlambat");
            const statusLabel = hasPartial ? "Ada pembayaran sebagian" : hasOverdue ? "Ada tagihan terlambat" : "Belum lunas";
            const statusClass = hasPartial ? "is-partial" : hasOverdue ? "is-overdue" : "is-unpaid";
            return (
              <button type="button" className={`payment-family-picker-row ${selected ? "is-selected" : ""}`} key={group.idKk} onClick={() => onToggleBill(group.bills[0])}>
                <span className="payment-family-picker-avatar">{selected ? <CheckCircle2 size={18}/> : ((family?.nama_kepala_keluarga || "K").trim().split(/\s+/).slice(0, 2).map(value => value[0]).join("").toUpperCase())}</span>
                <span className="payment-family-picker-info">
                  <b>{family?.nama_kepala_keluarga || "Keluarga"}</b>
                  <small>{family?.kode_kk || "KK " + group.idKk} · {group.bills.length} tagihan · {periodNames.join(", ")}</small>
                  <em className={statusClass}>{selectedCount > 0 && !selected ? selectedCount + " dari " + group.bills.length + " dipilih" : statusLabel}</em>
                </span>
                <span className="payment-family-picker-amount"><b>{formatMoney(totalRemaining)}</b><small>Total sisa</small></span>
                <ChevronRight size={17}/>
              </button>
            );
          })}
          {householdGroups.length === 0 && (
            <div className="payment-family-picker-empty">
              <Search size={24}/>
              <b>{hasSearch ? "Keluarga tidak ditemukan" : "Tidak ada keluarga dengan tagihan terbuka"}</b>
              <span>{hasSearch ? "Coba kata kunci nama atau kode KK yang lain." : "Belum ada keluarga dengan tagihan yang perlu dibayar."}</span>
            </div>
          )}
        </div>
        <div className="payment-family-picker-footer">
          <span>{selectedBillIds.length} tagihan dipilih</span>
          <div className="payment-family-picker-footer-actions">
            <button type="button" className="payment-family-picker-cancel" onClick={onClose}>Batalkan</button>
            <button type="button" className="payment-family-picker-confirm" disabled={!selectedBillIds.length} onClick={onConfirm}>Gunakan Pilihan</button>
          </div>
        </div>
      </section>
    </div>
  );
}
